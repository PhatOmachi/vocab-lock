/* File sinh ra từ src/ bằng "npm run build" — đừng sửa trực tiếp */
(() => {
  // src/core/util/text.js
  var clean = (s, max = 300) => String(s == null ? "" : s).replace(/\s+/g, " ").trim().slice(0, max);
  var wordKey = (en) => clean(en).toLowerCase();

  // src/ui/icon.js
  var ICONS = {
    speaker: ["M11 5 6 9H2v6h4l5 4V5z", "M15.5 8.5a5 5 0 0 1 0 7", "M19 5a10 10 0 0 1 0 14"],
    mic: ["M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z", "M19 10v2a7 7 0 0 1-14 0v-2", "M12 19v3"],
    wave: ["M4 10v4", "M8 6v12", "M12 3v18", "M16 7v10", "M20 10v4"],
    stop: ["M7 7h10v10H7z"],
    sparkles: ["M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z", "M19 3v4", "M21 5h-4", "M5 17v4", "M7 19H3"],
    check: ["M20 6 9 17l-5-5"],
    close: ["M18 6 6 18", "M6 6l12 12"],
    info: ["M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z", "M12 16v-4", "M12 8h.01"],
    error: ["M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z", "M12 8v4", "M12 16h.01"],
    success: ["M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z", "m9 12 2 2 4-4"],
    lock: ["M5 11h14v10H5z", "M8 11V7a4 4 0 0 1 8 0v4"],
    edit: ["M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z"],
    trash: ["M3 6h18", "M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6", "M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"],
    undo: ["M3 7v6h6", "M21 17a9 9 0 0 0-15-6.7L3 13"],
    search: ["M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z", "m21 21-4.3-4.3"],
    download: ["M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4", "M7 10l5 5 5-5", "M12 15V3"],
    upload: ["M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4", "M17 8l-5-5-5 5", "M12 3v12"],
    sliders: ["M4 21v-7", "M4 10V3", "M12 21v-9", "M12 8V3", "M20 21v-5", "M20 12V3", "M1 14h6", "M9 8h6", "M17 16h6"],
    book: ["M4 19.5A2.5 2.5 0 0 1 6.5 17H20", "M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"],
    key: ["M15.5 7.5 19 4", "M21 2l-2 2", "m18 5 3 3", "M11.4 11.6a5.5 5.5 0 1 1-7.8 7.8 5.5 5.5 0 0 1 7.8-7.8zM11.4 11.6 15.5 7.5"],
    plus: ["M12 5v14", "M5 12h14"],
    sync: ["M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16", "M3 21v-5h5", "M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8", "M21 3v5h-5"],
    eye: ["M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7z", "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"],
    play: ["M7 4l13 8-13 8z"],
    clock: ["M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z", "M12 6v6l4 2"],
    pause: ["M8 5v14", "M16 5v14"],
    chevron: ["m6 9 6 6 6-6"]
  };
  function icon(name, size = 16) {
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    const attrs = {
      viewBox: "0 0 24 24",
      width: size,
      height: size,
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
      class: "ic"
    };
    for (const [k, v] of Object.entries(attrs)) svg.setAttribute(k, v);
    for (const d of ICONS[name] || []) {
      const p = document.createElementNS(NS, "path");
      p.setAttribute("d", d);
      svg.appendChild(p);
    }
    return svg;
  }

  // src/core/speech/ipa-vi.js
  var IPA_V = {
    "iː": "i",
    "i": "i",
    "ɪ": "i",
    "e": "e",
    "ɛ": "e",
    "eː": "e",
    "ɛː": "e",
    "æ": "e",
    "ʌ": "â",
    "ɑː": "a",
    "ɑ": "a",
    "a": "a",
    "aː": "a",
    "ɒ": "o",
    "ɔː": "o",
    "ɔ": "o",
    "o": "ô",
    "oː": "ô",
    "ʊ": "u",
    "uː": "u",
    "u": "u",
    "ə": "ơ",
    "ɜː": "ơ",
    "ɜ": "ơ",
    "eɪ": "ây",
    "aɪ": "ai",
    "ɑɪ": "ai",
    "ɔɪ": "oi",
    "aʊ": "ao",
    "oʊ": "âu",
    "əʊ": "âu",
    "ɪə": "ia",
    "iə": "ia",
    "eə": "e",
    "ɛə": "e",
    "ʊə": "ua"
  };
  var IPA_C = {
    p: "p",
    b: "b",
    t: "t",
    d: "đ",
    k: "c",
    g: "g",
    f: "ph",
    v: "v",
    "θ": "th",
    "ð": "đ",
    s: "x",
    z: "d",
    "ʃ": "s",
    "ʒ": "gi",
    h: "h",
    "tʃ": "ch",
    "dʒ": "gi",
    m: "m",
    n: "n",
    "ŋ": "ng",
    l: "l",
    r: "r",
    j: "d",
    w: "u"
  };
  var IPA_TOKENS = [...Object.keys(IPA_V), ...Object.keys(IPA_C)].sort((a, b) => b.length - a.length);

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

  // src/ui/widgets.js
  var spinner = () => h("span", { class: "spin", "aria-hidden": "true" });
  var MSG_ICONS = { error: "error", success: "success", info: "info", ai: "sparkles" };
  function setMsg(el, kind, text, { loading = false } = {}) {
    el.className = `imsg ${kind || ""}`;
    el.textContent = "";
    if (!text) return;
    el.append(loading ? spinner() : icon(MSG_ICONS[kind] || "info", 16), h("span", {}, text));
  }
  function autoGrow(textarea, max, extra = 0) {
    const grow = () => {
      textarea.style.height = "auto";
      textarea.style.height = Math.min(textarea.scrollHeight + extra, max) + "px";
    };
    textarea.addEventListener("input", grow);
    return grow;
  }
  function submitOnCtrlEnter(form) {
    form.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        form.requestSubmit();
      }
    });
  }
  function fillAiPanel(panel, { pos, reading, example, exampleVi }) {
    const row = (...kids) => h("div", { class: "row" }, ...kids);
    const rows = [];
    if (pos || reading) rows.push(row(pos ? h("span", { class: "lbl" }, pos) : null, pos && reading ? " · " : null, reading ? `đọc: ${reading}` : null));
    if (example) {
      rows.push(row(h("i", {}, example)));
      if (exampleVi) rows.push(row(exampleVi));
    }
    panel.textContent = "";
    panel.hidden = !rows.length;
    if (rows.length) panel.append(icon("sparkles", 16), h("div", {}, ...rows));
  }

  // src/ui/speech.js
  var AGAIN_MS = 3e3;
  function createSpeak(send) {
    let last = { en: "", at: 0, slow: false };
    return async (en, button) => {
      en = clean(en, 120);
      if (!en) return null;
      const now = Date.now();
      const slow = last.en === en && now - last.at < AGAIN_MS && !last.slow;
      last = { en, at: now, slow };
      if (button) {
        button.classList.add("playing");
        button.title = slow ? "Đang đọc chậm…" : "Nghe phát âm (nhấn lần nữa để nghe chậm)";
      }
      const r = await send({ type: "speak", en, slow });
      if (button) setTimeout(() => button.classList.remove("playing"), 800);
      return r;
    };
  }

  // src/ui/static-page.js
  var $ = (sel) => document.querySelector(sel);
  var $$ = (sel) => [...document.querySelectorAll(sel)];
  function drawIcons() {
    for (const el of $$("[data-icon]")) {
      const svg = icon(el.dataset.icon, 16);
      svg.classList.add(...el.classList);
      el.replaceWith(svg);
    }
  }

  // src/features/popup/popup.js
  var LOOKUP_MS = 450;
  var MAX_SELECTION = 60;
  function timeLeft(ms) {
    if (ms <= 6e4) return "dưới 1 phút";
    const m = Math.round(ms / 6e4);
    return m < 60 ? `${m} phút` : `${Math.floor(m / 60)} giờ ${m % 60} phút`;
  }
  function nextQuizText({ pendingQuiz, settings, nextQuizAt }, learning) {
    if (pendingQuiz) return "Đang có câu hỏi chờ bạn trả lời trên trang web.";
    if (!settings.enabled) return "Đang tắt hỏi ngẫu nhiên.";
    if (!learning) return "Thêm vài từ để bắt đầu được hỏi nhé.";
    return `Câu hỏi tiếp theo trong khoảng ${timeLeft(nextQuizAt - Date.now())}.`;
  }
  function createPopup({ client, browser }) {
    const { send, storage } = client;
    const speak = createSpeak(send);
    const en = $("#en"), vi = $("#vi"), note = $("#note"), aiBtn = $("#aiBtn");
    const say = (...args) => setMsg($("#addMsg"), ...args);
    const growNote = autoGrow(note, 140, 2);
    let aiName = "AI";
    let extras = {};
    let viFromAi = false;
    let saved = [];
    async function render() {
      const d = await client.getState();
      const learned = d.words.filter((w) => w.learned).length, learning = d.words.length - learned;
      saved = d.words;
      aiName = d.caps.llmName || "AI";
      $("#cTotal").textContent = d.words.length;
      $("#cLearning").textContent = learning;
      $("#cLearned").textContent = learned;
      $("#enabled").checked = !!d.settings.enabled;
      aiBtn.hidden = !d.caps.llm;
      $("#next").textContent = nextQuizText(d, learning);
      $("#status").className = `smsg ${d.pendingQuiz ? "warning" : "neutral"}`;
    }
    let lookup = 0, timer = 0, pron = { ipa: "", reading: "" };
    function paintPron() {
      const ipa = pron.ipa || extras.ipaAI || "", reading = pron.reading || extras.reading || "";
      $("#ipa").textContent = ipa;
      $("#reading").textContent = reading ? `${ipa ? "· " : ""}đọc: ${reading}` : "";
    }
    async function refreshPron() {
      const text = clean(en.value, 120), mine = ++lookup;
      pron = { ipa: "", reading: "" };
      $("#pron").hidden = !text;
      $("#ipa").textContent = text ? "đang tra phiên âm…" : "";
      $("#reading").textContent = "";
      if (!text) return;
      const r = await send({ type: "getPron", en: text });
      if (mine !== lookup) return;
      pron = { ipa: r && r.ipa || "", reading: r && r.reading || "" };
      paintPron();
    }
    function setExtras(next) {
      extras = next;
      fillAiPanel($("#aiPanel"), extras);
    }
    function fillExisting() {
      const w = en.value.trim() && saved.find((x) => wordKey(x.en) === wordKey(en.value));
      if (!w || vi.value) return;
      vi.value = w.vi;
      note.value = w.note || "";
      growNote();
      say("info", "Từ này đã có — sửa nghĩa nếu muốn cập nhật.");
    }
    async function suggest() {
      const text = en.value.trim();
      if (!text) {
        say("error", "Nhập từ tiếng Anh trước đã.");
        en.focus();
        return;
      }
      aiBtn.disabled = true;
      say("ai", `${aiName} đang tra từ…`, { loading: true });
      const r = await send({ type: "aiFill", en: text });
      aiBtn.disabled = false;
      if (!r || !r.ok) {
        say("error", r && r.error || `Không gọi được ${aiName}.`);
        return;
      }
      if (!vi.value.trim() || viFromAi) {
        vi.value = r.vi;
        viFromAi = true;
      }
      setExtras({ pos: r.pos, ipaAI: r.ipaAI, reading: r.reading, example: r.example, exampleVi: r.exampleVi });
      paintPron();
      say("ai", `Đã điền gợi ý từ ${aiName} — kiểm tra lại rồi bấm Lưu.`);
    }
    async function save() {
      const r = await send({ type: "addWord", en: en.value, vi: vi.value, note: note.value, ...extras });
      if (!r || !r.ok) {
        say("error", r && r.error || "Không lưu được.");
        return;
      }
      say("success", r.status === "updated" ? "Đã cập nhật." : "Đã lưu vào danh sách học.");
      en.value = vi.value = note.value = "";
      growNote();
      setExtras({});
      refreshPron();
      en.focus();
    }
    async function prefill() {
      const { draftWord } = await storage.get("draftWord");
      if (draftWord) await storage.remove("draftWord");
      const picked = draftWord ? "" : await browser.selectedText();
      const text = draftWord || (picked.length <= MAX_SELECTION ? picked.replace(/\s+/g, " ") : "");
      if (!text) {
        en.focus();
        return;
      }
      en.value = text;
      refreshPron();
      fillExisting();
      vi.focus();
    }
    drawIcons();
    $("#spk").append(icon("speaker", 15));
    $("#spk").addEventListener("click", () => speak(en.value, $("#spk")));
    en.addEventListener("input", () => {
      setExtras({});
      clearTimeout(timer);
      timer = setTimeout(refreshPron, LOOKUP_MS);
    });
    en.addEventListener("change", fillExisting);
    vi.addEventListener("input", () => {
      viFromAi = false;
    });
    aiBtn.addEventListener("click", suggest);
    submitOnCtrlEnter($("#addForm"));
    $("#addForm").addEventListener("submit", (e) => {
      e.preventDefault();
      save();
    });
    $("#enabled").addEventListener("change", (e) => send({ type: "patchSettings", patch: { enabled: e.target.checked }, reschedule: true }));
    $("#quizNow").addEventListener("click", async () => {
      const r = await send({ type: "quizNow" });
      if (r && r.ok) say("success", "Đã gửi câu hỏi — xem trang web đang mở (không hiện ở trang edge:// hay tab mới).");
      else say("error", "Chưa có từ nào đang học để hỏi.");
    });
    $("#openOptions").addEventListener("click", () => browser.openOptions());
    storage.watch(render);
    render().then(prefill);
  }

  // src/platform/chrome/browser.js
  var chromeBrowser = {
    openOptions: () => chrome.runtime.openOptionsPage(),
    /** Phím tắt đang gán: [{ name, description, shortcut }] */
    async shortcuts() {
      try {
        return await chrome.commands.getAll();
      } catch (e) {
        return [];
      }
    },
    openShortcutSettings() {
      chrome.tabs.create({ url: `${navigator.userAgent.includes("Edg/") ? "edge" : "chrome"}://extensions/shortcuts` });
    },
    /** Phông chữ có trên máy: [{ value, label }] */
    fonts: () => new Promise((resolve) => {
      try {
        chrome.fontSettings.getFontList((list) => resolve((list || []).map((f) => ({ value: f.fontId, label: f.displayName || f.fontId }))));
      } catch (e) {
        resolve([]);
      }
    }),
    /** Chữ đang bôi đen ở trang web người dùng đang xem; '' nếu không đọc được */
    async selectedText() {
      try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!tab || !/^https?:/.test(tab.url || "")) return "";
        const [r] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => String(window.getSelection() || "").trim() });
        return r && r.result || "";
      } catch (e) {
        return "";
      }
    }
  };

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
      let port = null, settled = false, resolve;
      const p = new Promise((r) => {
        resolve = r;
      });
      const settle = (result) => {
        if (settled) return;
        settled = true;
        resolve(result);
        try {
          if (port) port.disconnect();
        } catch (e) {
        }
      };
      const dropped = () => {
        if (settled) return;
        settled = true;
        if (resend) send(msg).then(resolve);
        else resolve(null);
      };
      try {
        port = chrome.runtime.connect({ name: STREAM_PORT });
        port.onMessage.addListener((m) => {
          if (settled || !m) return;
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

  // src/entries/popup.js
  createPopup({ client: createChromeClient(), browser: chromeBrowser });
})();
