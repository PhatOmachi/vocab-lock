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

  // src/features/youtube/hook-client.js
  var HOOK = { cmd: "vl-dub-cmd", data: "vl-dub-data", audio: "vl-dub-audio", cc: "vl-dub-cc" };
  var tell = (o) => document.dispatchEvent(new CustomEvent(HOOK.cmd, { detail: JSON.stringify(o) }));
  function ask(cmd, { event, maxChars, mine, ms, late }) {
    return new Promise((resolve) => {
      const done = (r) => {
        clearTimeout(timer);
        document.removeEventListener(event, on);
        resolve(r);
      };
      const on = (e) => {
        let m = null;
        try {
          if (String(e.detail).length < maxChars) m = JSON.parse(e.detail);
        } catch (err) {
          return;
        }
        if (m && mine(m)) done(m);
      };
      const timer = setTimeout(() => done(late), ms);
      document.addEventListener(event, on);
      tell(cmd);
    });
  }
  var loadCaptions = (videoId2, skip = []) => ask(
    { cmd: "load", videoId: videoId2, skip },
    { event: HOOK.data, maxChars: 6e6, mine: (m) => m.videoId === videoId2, ms: 16e3, late: { status: "timeout" } }
  );
  var seq = 0;
  function fetchAudio(videoId2, from, to) {
    const n = ++seq;
    return ask(
      { cmd: "audio", videoId: videoId2, n, from, to },
      { event: HOOK.audio, maxChars: 2e7, mine: (m) => m.n === n && m.videoId === videoId2, ms: 3e3, late: { status: "none" } }
    );
  }
  var nativeCaptions = (on) => ask({ cmd: "cc", on }, { event: HOOK.cc, maxChars: 100, mine: () => true, ms: 1e3, late: { on: false } }).then((r) => r.on);
  var restoreCc = (on) => tell({ cmd: "restoreCc", on });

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
    const NS2 = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS2, "svg");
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
      const p = document.createElementNS(NS2, "path");
      p.setAttribute("d", d);
      svg.appendChild(p);
    }
    return svg;
  }

  // src/features/youtube/menu.css
  var menu_default = '/* Bảng công tắc của nút VI. Kích thước, màu đo từ .ytp-settings-menu thật và trang con của nó (12/2026).\n   Nền đậm hơn một chút vì chữ khó đọc trên cảnh sáng */\n:host{all:initial;position:absolute;inset:0;z-index:2300;pointer-events:none;display:none}\n:host([data-open]){display:block}\n.menu{box-sizing:border-box;position:absolute;right:12px;width:min(385px,calc(100% - 24px));padding:8px;border-radius:12px;overflow:hidden auto;overscroll-behavior:contain;\n  pointer-events:auto;background:rgba(0,0,0,.7);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);color:#eee;\n  font:400 14px/1.3 "YouTube Noto",Roboto,Arial,Helvetica,sans-serif;text-shadow:0 0 2px rgba(0,0,0,.5);user-select:none;-webkit-user-select:none}\n.row{all:unset;box-sizing:border-box;display:flex;align-items:center;width:100%;min-height:48px;padding:4px 8px;border-radius:8px;cursor:pointer}\n.row:hover{background:rgba(255,255,255,.1)}\n.row:focus-visible{outline:2px solid #fff;outline-offset:-2px}\n.row>svg{flex:none;width:24px;height:24px;margin-right:24px}\n.label{flex:1;min-width:0;padding-right:15px}\n.tog{flex:none;position:relative;width:40px;height:24px;border-radius:12px;background:rgba(0,0,0,.3);transition:background .08s}\n.tog::after{content:"";position:absolute;left:2px;top:2px;width:20px;height:20px;border-radius:50%;background:rgba(255,255,255,.7);transition:transform .08s,background .08s}\n.row[aria-checked=true] .tog{background:rgba(255,255,255,.3)}\n.row[aria-checked=true] .tog::after{transform:translateX(16px);background:#fff}\n.val{flex:none;color:rgba(255,255,255,.7)}\n.go{flex:none;display:flex;opacity:.7;transform:rotate(-90deg)}\n.menu.sub{width:min(300px,calc(100% - 24px));padding-top:0}\n.head{display:flex;align-items:center;margin:0 -8px 8px;padding:8px;border-bottom:1px solid rgba(255,255,255,.2)}\n.back{all:unset;display:flex;align-items:center;flex:1;min-height:40px;border-radius:8px;font-weight:500;cursor:pointer}\n.back>svg{flex:none;width:20px;height:20px;margin:0 6px;transform:rotate(90deg)}\n.back:hover,.opt:hover{background:rgba(255,255,255,.1)}\n.back:focus-visible,.opt:focus-visible{outline:2px solid #fff;outline-offset:-2px}\n.opt{all:unset;box-sizing:border-box;display:flex;align-items:center;width:100%;min-height:40px;padding:0 20px 0 10px;border-radius:8px;cursor:pointer}\n.opt>svg{flex:none;width:18px;height:18px;margin-right:12px;visibility:hidden}\n.opt[aria-checked=true]>svg{visibility:visible}\n.hint{padding:0 10px 8px;color:rgba(255,255,255,.7);font-size:13px}\n@media (forced-colors:active){.tog,.menu{border:1px solid}.tog::after{background:ButtonText}}\n';

  // src/features/youtube/page.js
  var MASTHEAD = 56;
  var SLOT = 78;
  var $ = (sel) => document.querySelector(sel);
  var isShorts = () => location.pathname.startsWith("/shorts/");
  var playerId = () => isShorts() ? "shorts-player" : "movie_player";
  var player = () => document.getElementById(playerId());
  var videoEl = () => $(`#${playerId()} video`);
  function videoId() {
    if (isShorts()) return location.pathname.split("/")[2];
    return location.pathname === "/watch" ? new URLSearchParams(location.search).get("v") || "" : "";
  }
  var inAd = () => {
    const p = player();
    return !!p && p.classList.contains("ad-showing");
  };
  var cc = {
    get el() {
      return isShorts() ? null : $("#movie_player .ytp-subtitles-button");
    },
    get on() {
      const b = cc.el;
      return !!b && b.getAttribute("aria-pressed") === "true";
    },
    get off() {
      const b = cc.el;
      return !!b && b.getAttribute("aria-pressed") === "false";
    },
    click() {
      const b = cc.el;
      if (b) b.click();
    }
  };
  function controlSlot() {
    if (isShorts()) {
      const bar2 = [...document.querySelectorAll("reel-action-bar-view-model")].find((x) => x.offsetWidth);
      if (!bar2) return null;
      const like = bar2.querySelector("like-button-view-model");
      const corner = like && like.getBoundingClientRect().top < SLOT + MASTHEAD && $("ytd-shorts-player-controls #right-controls");
      return corner ? { bar: corner, before: corner.firstChild, kind: "corner" } : { bar: bar2, before: bar2.firstChild, kind: "column" };
    }
    const b = cc.el, bar = b ? b.parentNode : $("#movie_player .ytp-right-controls");
    return bar && { bar, before: b || bar.firstChild, kind: "player" };
  }
  function coveredBottom() {
    const p = player();
    if (!isShorts()) {
      const bar = p.querySelector(".ytp-chrome-bottom");
      return bar && bar.offsetHeight || 48;
    }
    const at = p.getBoundingClientRect();
    const tops = [...document.querySelectorAll("yt-reel-metapanel-view-model")].map((x) => x.getBoundingClientRect()).filter((r) => r.height && r.bottom > at.top && r.top < at.bottom).map((r) => at.bottom - r.top);
    return Math.round(Math.min(at.height / 2, Math.max(48, ...tops)));
  }
  var coveredTop = () => isShorts() ? 72 : 12;
  function closeSettingsMenu() {
    const b = $('#movie_player .ytp-settings-button[aria-expanded="true"]');
    if (b) b.click();
  }
  function swallowVideoClick(e) {
    if (e.target.closest && e.target.closest(".html5-video-container")) {
      e.stopPropagation();
      e.preventDefault();
    }
  }
  function hideNativeCaptions() {
    const css = document.createElement("style");
    css.id = "vl-dub-css";
    css.textContent = ":is(#movie_player,#shorts-player) .ytp-caption-window-container{display:none!important}";
    document.head.append(css);
    return () => css.remove();
  }

  // src/features/youtube/menu.js
  var PAGE_CSS = "#movie_player[data-vl-menu]{cursor:auto!important}#movie_player[data-vl-menu] .ytp-chrome-bottom{opacity:1!important}";
  function make(tag, cls, text) {
    const n = document.createElement(tag);
    n.className = cls;
    if (tag === "button") n.type = "button";
    if (text) n.append(text);
    return n;
  }
  function badge(text) {
    const NS2 = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS2, "svg");
    const add = (tag, attrs) => {
      const n = document.createElementNS(NS2, tag);
      for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
      svg.append(n);
      return n;
    };
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    add("rect", { x: "2", y: "4", width: "20", height: "16", rx: "2", fill: "none", stroke: "currentColor", "stroke-width": "2" });
    add("text", { x: "12", y: "15.4", "text-anchor": "middle", fill: "currentColor", "font-size": "9.5", "font-weight": "700", "font-family": "Roboto, Arial, sans-serif" }).textContent = text;
    return svg;
  }
  function createMenu({ rows, onSize = () => {
  } }) {
    const host = document.createElement("vl-menu");
    const root = host.attachShadow({ mode: "open" });
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(menu_default);
    root.adoptedStyleSheets = [sheet];
    const menu = make("div", "menu");
    menu.setAttribute("role", "menu");
    root.append(menu);
    const pageStyle = document.createElement("style");
    pageStyle.textContent = PAGE_CSS;
    let opener = null, sub = null;
    const items = rows.map((r) => {
      const b = make("button", "row"), end = make("span", r.on ? "tog" : "go");
      b.dataset.id = r.id;
      b.setAttribute("role", r.on ? "menuitemcheckbox" : "menuitem");
      if (!r.on) end.append(icon("chevron", 16));
      b.append(r.text ? badge(r.text) : icon(r.icon, 24), make("span", "label", r.label));
      if (r.options) {
        b.setAttribute("aria-haspopup", "menu");
        b.append(make("span", "val"));
      }
      b.append(end);
      b.addEventListener("click", (e) => {
        if (r.options) return page(r, e.detail === 0);
        if (r.on) r.run(!r.on());
        else r.run();
        paint();
      });
      return b;
    });
    const nameOf = (r) => {
      const v = r.value(), o = r.options().find((x) => x[0] === v);
      return o ? o[1] : String(v);
    };
    function paint() {
      rows.forEach((r, i) => {
        if (r.on) items[i].setAttribute("aria-checked", String(!!r.on()));
        if (r.options) items[i].querySelector(".val").textContent = nameOf(r);
      });
      if (sub) for (const b of menu.querySelectorAll(".opt")) b.setAttribute("aria-checked", String(b.vlValue === sub.value()));
    }
    function page(r, focus) {
      const from = sub;
      sub = r;
      menu.classList.toggle("sub", !!r);
      menu.setAttribute("aria-label", r ? r.label : "Thuyết minh và phụ đề (Vocab Lock)");
      if (r) {
        const head = make("div", "head"), back = make("button", "back", r.label);
        back.setAttribute("role", "menuitem");
        back.setAttribute("aria-label", `${r.label}, quay lại`);
        back.prepend(icon("chevron", 20));
        back.addEventListener("click", (e) => page(null, e.detail === 0));
        head.append(back);
        menu.replaceChildren(head, make("div", "hint", r.hint()), ...r.options().map(([v, text]) => {
          const b = make("button", "opt", text);
          b.vlValue = v;
          b.setAttribute("role", "menuitemradio");
          b.prepend(icon("check", 18));
          b.addEventListener("click", (e) => {
            r.pick(v);
            page(null, e.detail === 0);
          });
          return b;
        }));
      } else menu.replaceChildren(...items);
      menu.scrollTop = 0;
      paint();
      if (focus) (r ? menu.querySelector(".opt[aria-checked=true]") || menu.querySelector(".opt") : items[Math.max(0, rows.indexOf(from))]).focus();
      if (opener) onSize();
    }
    function open(player2, by, focus) {
      if (opener) return;
      opener = by;
      const low = coveredBottom() + 3;
      menu.style.bottom = `${low}px`;
      menu.style.maxHeight = `calc(100% - ${low + coveredTop()}px)`;
      if (host.parentNode !== player2) player2.append(host);
      if (!pageStyle.isConnected) document.head.append(pageStyle);
      player2.setAttribute("data-vl-menu", "");
      page(null);
      host.setAttribute("data-open", "");
      document.addEventListener("click", outside, true);
      document.addEventListener("keydown", onKey, true);
      if (focus) items[0].focus();
      onSize();
    }
    function close() {
      if (!opener) return;
      const by = opener, inside = !!root.activeElement;
      opener = null;
      host.removeAttribute("data-open");
      host.parentNode.removeAttribute("data-vl-menu");
      document.removeEventListener("click", outside, true);
      document.removeEventListener("keydown", onKey, true);
      if (inside) by.focus();
      onSize();
    }
    function outside(e) {
      const path = e.composedPath();
      if (!e.isTrusted) return;
      if (path.includes(host) || path.includes(opener)) return;
      close();
      if (e.target.closest && e.target.closest(".html5-video-container")) {
        e.stopPropagation();
        e.preventDefault();
      }
    }
    function onKey(e) {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      close();
    }
    menu.addEventListener("mousedown", (e) => e.preventDefault());
    menu.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft" && sub) {
        e.preventDefault();
        return page(null, true);
      }
      const step = { ArrowDown: 1, ArrowUp: -1 }[e.key], list = [...menu.querySelectorAll("button")];
      if (!step) return;
      e.preventDefault();
      list[(list.indexOf(root.activeElement) + step + list.length) % list.length].focus();
    });
    for (const t of ["click", "dblclick", "mousedown", "mouseup", "pointerdown", "pointerup", "keydown", "keyup"]) host.addEventListener(t, (e) => e.stopPropagation());
    return {
      host,
      open,
      close,
      paint,
      get isOpen() {
        return !!opener;
      },
      /** Mép trên của bảng cách đáy trình phát bao nhiêu; 0 khi đang đóng */
      get top() {
        return opener ? parseFloat(menu.style.bottom) + menu.offsetHeight : 0;
      }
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

  // src/features/youtube/note.js
  var HOST = "position:absolute;right:16px;bottom:136px;z-index:60;display:none;max-width:min(420px,80%)";
  var BOX = "font:500 14px/1.45 Roboto,Arial,sans-serif;color:#fff;background:rgba(33,33,33,.96);border:1px solid rgba(255,255,255,.28);border-radius:10px;padding:9px 13px;display:flex;gap:12px;align-items:center;box-shadow:0 2px 10px rgba(0,0,0,.35)";
  var BUTTON = "font:inherit;border:0;border-radius:16px;padding:5px 12px;cursor:pointer;white-space:nowrap;";
  var MAIN = "color:#0f0f0f;background:#fff";
  var OTHER = "color:#fff;background:rgba(255,255,255,.18)";
  var styled = (el, css) => {
    el.style.cssText = css;
    return el;
  };
  function createNote({ clear }) {
    let host = null, box = null, timer = 0, text = "";
    function build() {
      host = styled(document.createElement("vl-dub"), HOST);
      box = styled(h("div", { role: "status" }), BOX);
      host.attachShadow({ mode: "closed" }).append(box);
      for (const t of ["click", "dblclick", "mousedown", "pointerdown"]) host.addEventListener(t, (e) => e.stopPropagation());
    }
    const note = {
      get text() {
        return text;
      },
      place() {
        if (host) host.style.bottom = `${Math.max(136, coveredBottom() + 16, clear())}px`;
      },
      hide() {
        note.say("");
      },
      /** text rỗng = ẩn. ms: tự ẩn sau ngần ấy. buttons: [[nhãn, hàm]] */
      say(next, { ms = 0, buttons = [] } = {}) {
        clearTimeout(timer);
        text = next;
        if (!text) {
          if (host) host.style.display = "none";
          return;
        }
        const p = player();
        if (!p) return;
        if (!host) build();
        if (host.parentNode !== p) p.append(host);
        box.replaceChildren(
          h("span", {}, text),
          ...buttons.map(([label, onclick], i) => styled(h("button", { type: "button", onclick }, label), BUTTON + (i ? OTHER : MAIN)))
        );
        note.place();
        host.style.display = "block";
        if (ms) timer = setTimeout(note.hide, ms);
      },
      /** Hỏi có / không ngay trên trình phát */
      confirm: (question, yes, no) => new Promise((resolve) => {
        note.say(question, { buttons: [[yes, () => {
          note.hide();
          resolve(true);
        }], [no, () => resolve(false)]] });
      })
    };
    return note;
  }

  // src/features/youtube/player-button.js
  var ROUND = "box-sizing:border-box;display:flex;padding:0;border:0;color:inherit;width:48px;height:48px;border-radius:50%;cursor:pointer;background:var(--yt-sys-color-baseline--additive-background,rgba(128,128,128,.25))";
  var ON_VIDEO = ";color:#fff;background:rgba(0,0,0,.3);margin-right:8px;pointer-events:auto";
  var COLUMN = "display:flex;flex-direction:column;align-items:center;flex:none;width:48px;height:78px;color:var(--yt-sys-color-baseline--text-primary,#8a8a8a);--vl-ink:var(--yt-sys-color-baseline--text-primary-inverse,#fff)";
  var NAME = "margin-top:4px;font:400 12px/18px Roboto,Arial,sans-serif;white-space:nowrap;cursor:default";
  var NS = "http://www.w3.org/2000/svg";
  function svgNode(tag, attrs, ...kids) {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    n.append(...kids);
    return n;
  }
  function createPlayerButton({ label, onClick }) {
    const box = svgNode("path", { d: "M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-7l-4 3.5V17H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z", fill: "none", stroke: "currentColor", "stroke-width": "1.8", "stroke-linejoin": "round" });
    const text = svgNode("text", { x: "12", y: "13.7", "text-anchor": "middle", fill: "currentColor", "font-size": "8.5", "font-weight": "700", "font-family": "Roboto, Arial, sans-serif" }, "VI");
    const bar = svgNode("rect", { x: "4", y: "21.6", width: "16", height: "2.2", rx: "1.1", fill: "#f03" });
    const svg = svgNode("svg", { viewBox: "0 0 24 24" }, box, text, bar);
    svg.style.cssText = "display:block;margin:auto;width:24px;height:24px;pointer-events:none";
    const el = document.createElement("button");
    el.className = "ytp-button vl-dub-btn";
    el.type = "button";
    el.setAttribute("aria-haspopup", "menu");
    el.setAttribute("aria-label", label);
    el.append(svg);
    el.addEventListener("click", (e) => {
      e.stopPropagation();
      const byKey = e.detail === 0;
      if (!byKey) el.blur();
      onClick(byKey);
    });
    const column = document.createElement("div"), name = document.createElement("span");
    column.className = "vl-dub-column";
    column.style.cssText = COLUMN;
    name.style.cssText = NAME;
    name.textContent = "Thuyết minh";
    name.setAttribute("aria-hidden", "true");
    let pulse = null;
    return {
      el,
      /** slot: của controlSlot() */
      isIn: (slot) => slot.kind === "column" ? el.parentNode === column && column.parentNode === slot.bar : el.parentNode === slot.bar,
      put({ bar: place, before, kind }) {
        el.className = kind === "player" ? "ytp-button vl-dub-btn" : "vl-dub-btn";
        el.style.cssText = { player: "color:#fff", column: ROUND, corner: ROUND + ON_VIDEO }[kind];
        if (kind === "column") column.append(el, name);
        else column.remove();
        place.insertBefore(kind === "column" ? column : el, before);
      },
      /** state: off | loading | on */
      paint(state, menuOpen) {
        el.title = menuOpen ? "" : label;
        el.setAttribute("aria-expanded", String(menuOpen));
        if (el.dataset.state === state) return;
        el.dataset.state = state;
        bar.style.display = state === "off" ? "none" : "";
        box.setAttribute("fill", state === "on" ? "currentColor" : "none");
        text.setAttribute("fill", state === "on" ? "var(--vl-ink,#0f0f0f)" : "currentColor");
        if (pulse) pulse.cancel();
        pulse = state === "loading" ? svg.animate({ opacity: [1, 0.3, 1] }, { duration: 1100, iterations: Infinity }) : null;
      }
    };
  }

  // src/core/dub/speech-plan.js
  var CPS = 15;
  var PAUSE = 0.8;
  var MIN_VIDEO = 0.85;
  var innerStops = (vi) => (String(vi).trim().match(/[.?!…]+["'”’)]*\s+(?=\S)/g) || []).length;
  var withVideo = (voice, rate) => rate > 1 ? Math.min(2, voice * rate) : voice;
  function planSpeech({ vi, win, rate = 1, late = 0, cps = CPS, fixed = 0, maxRate = 1.4, gap = PAUSE, need = String(vi || "").length / cps + innerStops(vi) * PAUSE }) {
    const avail = Math.max(0.5, win / rate - Math.max(0, late) - gap);
    const voice = fixed ? withVideo(fixed, rate) : Math.min(withVideo(maxRate, rate), Math.max(1, need / avail));
    const left = need / voice;
    const video = left > avail * 1.02 ? rate * Math.max(MIN_VIDEO, avail / left) : rate;
    return { voice: Math.round(voice * 100) / 100, video: Math.round(video * 100) / 100, over: Math.max(0, left - avail * (rate / video)) };
  }
  function lastWordAt(vi) {
    const m = /[\p{L}\p{N}%$€£+]+[^\p{L}\p{N}\s]*\s*$/u.exec(String(vi || ""));
    return m ? m.index : 0;
  }

  // src/core/dub/transcript.js
  var SPACE = /[\s\u200b]+/;
  var STOP = /[.?!…]["'”’)]*$/;
  var CLAUSE = /[,;:–—]["'”’)]*$/;
  function parseJson3(body) {
    let j = body;
    if (typeof body === "string") {
      try {
        j = JSON.parse(body);
      } catch (e) {
        return [];
      }
    }
    const events = j && Array.isArray(j.events) ? j.events.slice(0, 5e4) : [];
    const out = [];
    const push = (text, s) => {
      if (/[\p{L}\p{N}]/u.test(text)) out.push({ t: text.slice(0, 80), s: Math.round(s) });
    };
    for (const e of events) {
      if (!e || !Array.isArray(e.segs) || e.aAppend) continue;
      const t0 = Number(e.tStartMs);
      if (!Number.isFinite(t0) || t0 < 0) continue;
      const segs = e.segs.map((g) => ({ t: String(g && g.utf8 || ""), o: Number(g && g.tOffsetMs) || 0 }));
      if (segs.some((g) => g.o > 0)) {
        for (const g of segs) {
          if (/^\s*\[.*\]\s*$/.test(g.t)) continue;
          for (const w of g.t.replace(/>>+/g, " ").split(SPACE)) push(w, t0 + g.o);
        }
        continue;
      }
      const full = segs.map((g) => g.t).join("").replace(/\[[^\]]*\]|[♪♫]|>>+/g, " ");
      const words = full.split(SPACE).filter(Boolean);
      const total = words.reduce((n, w) => n + w.length + 1, 0) || 1;
      const dur = Math.max(0, Number(e.dDurationMs) || 0);
      let at = 0;
      for (const w of words) {
        push(w, t0 + dur * at / total);
        at += w.length + 1;
      }
    }
    return out.sort((a, b) => a.s - b.s);
  }
  function charBudget(d, cps = CPS) {
    return Math.max(12, Math.floor(Math.max(0, d - PAUSE) * cps * 1.15));
  }
  function buildUnits(words, until) {
    const list = Array.isArray(words) ? words : [];
    const end = list.map((w, i) => i + 1 < list.length ? list[i + 1].s : w.s + 1500);
    const stopAt = new Array(list.length + 1).fill(Infinity);
    for (let i = list.length - 1; i >= 0; i--) stopAt[i] = STOP.test(list[i].t) ? end[i] : stopAt[i + 1];
    const units = [];
    let a = 0;
    const flush = (to) => {
      if (to < a) return;
      const part = list.slice(a, to + 1);
      units.push({ id: units.length + 1, s: list[a].s, en: part.map((w) => w.t).join(" ").slice(0, 800), w: part.map((w) => w.s) });
      a = to + 1;
    };
    const softest = (to) => {
      let best = to, top = -1;
      for (let k = a; k <= to; k++) {
        const d = end[k] - list[a].s;
        if (d < 6e3 || d > 12e3) continue;
        const score = end[k] - list[k].s + (CLAUSE.test(list[k].t) ? 400 : 0);
        if (score >= top) {
          top = score;
          best = k;
        }
      }
      return best;
    };
    list.forEach((w, i) => {
      const gap = end[i] - w.s, d = end[i] - list[a].s;
      if (STOP.test(w.t)) {
        if (d > 4500 || d > 1500 && gap > 900) flush(i);
        return;
      }
      const rest = stopAt[i + 1] - end[i];
      const near = d + rest <= 13500;
      if (gap > 2500 && d > 1500 || CLAUSE.test(w.t) && d > 5500 && rest > 3e3 || (near ? gap > 1200 && d > 5e3 && rest > 2e3 : d > 5e3 && gap > 650 || d > 8e3 && gap > 400)) flush(i);
      else if (!near && d > 12e3) flush(softest(i));
    });
    flush(list.length - 1);
    units.forEach((u, i) => {
      const next = units[i + 1] ? units[i + 1].s : until > u.s ? until : u.s + 5e3;
      u.d = Math.max(0.3, (next - u.s) / 1e3);
      u.max = Math.min(700, charBudget(u.d - innerStops(u.en) * PAUSE));
    });
    return units;
  }
  function settle(words, heard, all) {
    if (!words.length) return { units: [], rest: [] };
    if (all) return { units: buildUnits(words, heard), rest: [] };
    let k = words.length - 1;
    while (k >= 0 && !STOP.test(words[k].t)) k--;
    let n = k + 1;
    const whole = n > 0;
    if (!whole) {
      if (heard - words[0].s < 16e3) return { units: [], rest: words };
      n = words.length;
    }
    const units = buildUnits(words.slice(0, n), words[n] ? words[n].s : heard);
    const last = units[units.length - 1];
    if (!whole || last.d < 4.5) {
      units.pop();
      n -= last.en.split(" ").length;
    }
    const rest = words.slice(n);
    if (whole && units.length && rest.length && heard - rest[0].s >= 16e3) {
      const more = settle(rest, heard);
      return { units: units.concat(more.units), rest: more.rest };
    }
    return { units, rest };
  }
  function begun(units, t) {
    let a = 0, b = units.length;
    while (a < b) {
      const m = a + b >> 1;
      if (units[m].s <= t) a = m + 1;
      else b = m;
    }
    return a;
  }
  function locate(units, t) {
    let i = 0;
    while (i < units.length && units[i].s + units[i].d * 500 < t) i++;
    return i;
  }
  function playing(units, t) {
    const i = begun(units, t) - 1;
    return i >= 0 && t < units[i].s + units[i].d * 1e3 ? i : i + 1;
  }

  // src/core/dub/caption-lines.js
  var LINGER = 3e3;
  var WORD_MAX = 1200;
  function capLines(u, max = 84) {
    const list = u.en.split(" "), end = u.s + u.d * 1e3;
    let at = u.w;
    if (!Array.isArray(at) || at.length < list.length) {
      const total = u.en.length + 1, span = Math.min(end - u.s, total * 90);
      let n = 0;
      at = list.map((t) => {
        const s = u.s + span * n / total;
        n += t.length + 1;
        return s;
      });
    }
    const lines = [];
    let cur = null, len = 0;
    list.forEach((t, i) => {
      const s = at[i], next = i + 1 < list.length ? at[i + 1] : end;
      const full = cur && (len + t.length + 1 > max || len > max * 0.6 && /[.?!,;:…]$/.test(cur.words[cur.words.length - 1].t));
      if (!cur || full) {
        if (cur) cur.e = s;
        cur = { s, e: end, words: [] };
        lines.push(cur);
        len = -1;
      }
      cur.words.push({ t, s, e: Math.min(next, s + WORD_MAX) });
      len += t.length + 1;
    });
    if (cur) cur.e = Math.min(end, cur.words[cur.words.length - 1].s + LINGER);
    return lines;
  }
  var lineCache = /* @__PURE__ */ new WeakMap();
  function captionAt(units, t) {
    const unit = units[begun(units, t) - 1];
    if (!unit) return null;
    if (!lineCache.has(unit)) lineCache.set(unit, capLines(unit));
    const line = lineCache.get(unit).find((l) => l.s <= t && t < l.e);
    return line ? { unit, line, i: line.words.findIndex((w) => w.s <= t && t < w.e) } : null;
  }
  var LEAD = new Set("và nhưng để vì nên mà thì là của trong với cho khi nếu hoặc hay rồi từ tới đến ở như những các một do bởi tại sau trước theo về bằng còn chứ cũng đã đang sẽ có không được bị vẫn cái mỗi mọi mình bạn họ tôi chúng".split(" "));
  var endsOf = (list) => {
    let n = -1;
    return list.map((t) => n += t.length + 1);
  };
  function splitVi(vi, lines) {
    const words = String(vi || "").split(/\s+/).filter(Boolean), n = lines.length;
    if (words.length < n * 2) return lines.map(() => words.join(" "));
    const en = lines.flatMap((l) => l.words.map((w) => w.t)), enEnd = endsOf(en), viEnd = endsOf(words);
    const stops = (list, e) => e.filter((x, i) => STOP.test(list[i]) || i === list.length - 1);
    let a = stops(en, enEnd), b = stops(words, viEnd);
    if (a.length !== b.length) {
      a = a.slice(-1);
      b = b.slice(-1);
    }
    const place = (x) => {
      const k = a.findIndex((v) => x <= v), a0 = k ? a[k - 1] : 0, b0 = k ? b[k - 1] : 0;
      return b0 + (x - a0) / (a[k] - a0) * (b[k] - b0);
    };
    const out = [];
    let from = 0, count = 0;
    for (let k = 0; k < n - 1; k++) {
      count += lines[k].words.length;
      const last = en[count - 1], want = place(enEnd[count - 1]);
      const hard = STOP.test(last) ? 24 : CLAUSE.test(last) ? 14 : 10;
      let best = from, least = Infinity;
      for (let i = from; i < words.length - (n - 1 - k); i++) {
        const rough = STOP.test(words[i]) ? 0 : CLAUSE.test(words[i]) ? STOP.test(last) ? 14 : 2 : hard + (LEAD.has(words[i + 1].toLowerCase()) ? 0 : 7);
        const cost = Math.abs(viEnd[i] - want) + rough;
        if (cost < least) {
          least = cost;
          best = i;
        }
      }
      out.push(words.slice(from, best + 1).join(" "));
      from = best + 1;
    }
    out.push(words.slice(from).join(" "));
    return out;
  }
  var viCache = /* @__PURE__ */ new WeakMap();
  function viAt(cap, vi) {
    if (!cap || !vi) return "";
    const lines = lineCache.get(cap.unit);
    let c = viCache.get(cap.unit);
    if (!c || c.vi !== vi) viCache.set(cap.unit, c = { vi, list: splitVi(vi, lines) });
    return c.list[lines.indexOf(cap.line)] || "";
  }
  var bareWord = (t) => String(t || "").replace(/^[^\p{L}\p{N}$€£]+|[^\p{L}\p{N}%+#]+$/gu, "");
  var barePhrase = (t) => String(t || "").replace(/^[^\p{L}\p{N}$€£]+|[^\p{L}\p{N}%+#?!]+$/gu, "");

  // src/features/youtube/caption.css
  var caption_default = "/* Phụ đề tự vẽ trên trình phát */\n:host{all:initial;position:absolute;inset:0;z-index:58;pointer-events:none;display:block}\n.row{position:absolute;left:4%;right:4%;display:flex;justify-content:center}\n.box{box-sizing:border-box;max-width:80%;padding:.16em .42em .24em;border-radius:.22em;background:rgba(8,8,8,.75);color:#fff;\n  line-height:1.42;text-align:center;text-wrap:balance;overflow-wrap:anywhere;user-select:none;-webkit-user-select:none}\n.vi{color:#ffe08a;font-size:.9em;margin-top:.1em}\n.vi:empty{display:none}\n.solo .vi{color:#fff;font-size:1em;margin-top:0}\n.row[data-align=left]{justify-content:flex-start}\n.row[data-align=right]{justify-content:flex-end}\n.row:not([data-align=center]) .box{max-width:46%}\n.row[data-align=left] .box{text-align:left}\n.row[data-align=right] .box{text-align:right}\n.w{pointer-events:auto;cursor:pointer;padding:.14em .09em;margin:0 -.09em;border-radius:.16em;\n  text-decoration:none solid #ffd54a max(2px,.075em);text-underline-offset:.2em;text-decoration-skip-ink:none}\n.w.on{text-decoration-line:underline}\n.w:hover{background:rgba(255,255,255,.2)}\n.row.look .w.on{text-decoration-line:none}\n.sp{padding:.14em 0;text-decoration:none solid #ffd54a max(2px,.075em);text-underline-offset:.2em;text-decoration-skip-ink:none}\n.row .look.look{text-decoration-line:underline;background:rgba(255,213,74,.3)}\n.look:not(.a){padding-left:0;margin-left:0;border-top-left-radius:0;border-bottom-left-radius:0}\n.look:not(.z){padding-right:0;margin-right:0;border-top-right-radius:0;border-bottom-right-radius:0}\n.row.drag .w{cursor:text}\n.row.drag .w:not(.look):hover{background:none}\n";

  // src/features/youtube/caption.js
  var YT_FONT = '"YouTube Noto", Roboto, "Segoe UI", Arial, sans-serif';
  var YT_RATIO = 1 / 22.5;
  function createCaption({ player: player2, onWord = () => {
  }, onLeave = () => {
  }, onPress = () => false, onPick = () => {
  }, onSize = () => {
  }, height = 0 }) {
    const host = document.createElement("vl-cap");
    const root = host.attachShadow({ mode: "open" });
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(caption_default);
    root.adoptedStyleSheets = [sheet];
    const row = document.createElement("div"), box = document.createElement("div"), en = document.createElement("div"), vi = document.createElement("div");
    const text = document.createElement("span"), viText = document.createElement("span");
    row.className = "row";
    box.className = "box";
    row.style.display = "none";
    vi.className = "vi";
    vi.lang = "vi";
    en.append(text);
    box.append(en, vi);
    row.append(box);
    root.append(row);
    host.lang = "en";
    let cfg = { font: "", size: 100, align: "center", en: true, vi: true };
    let line = null, sub = "", words = [], gaps = [], on = -1, over = null, drag = null, px = 0, bottom = 0;
    let ytRatio = YT_RATIO, ytFont = YT_FONT;
    const side = () => Math.min(player2.clientHeight, player2.clientWidth);
    function followYouTube() {
      const seg = player2.querySelector(".ytp-caption-segment");
      if (!seg || !side()) return;
      const st = getComputedStyle(seg), size = parseFloat(st.fontSize);
      if (size > 4) ytRatio = Math.min(0.2, size / side());
      if (st.fontFamily) ytFont = st.fontFamily;
    }
    function fit() {
      box.style.width = "";
      if (!line) return;
      const pad = parseFloat(getComputedStyle(box).paddingLeft) * 2;
      const w = Math.max(text.getBoundingClientRect().width, sub ? viText.getBoundingClientRect().width : 0);
      if (w) box.style.width = `${Math.ceil(w + pad) + 1}px`;
    }
    function reveal() {
      en.style.display = cfg.en ? "" : "none";
      box.classList.toggle("solo", !cfg.en);
      row.style.display = line && (cfg.en || sub) ? "" : "none";
    }
    function layout() {
      reveal();
      if (!height) followYouTube();
      px = Math.max(
        !height && isShorts() ? 14 : 11,
        // khung Shorts hẹp, tính theo tỉ lệ thì chữ quá nhỏ
        (height || side()) * ytRatio * (cfg.size / 100)
      );
      bottom = height ? 18 : coveredBottom() + 24;
      row.dataset.align = cfg.align;
      row.style.bottom = `${bottom}px`;
      box.style.fontSize = `${px.toFixed(1)}px`;
      box.style.fontFamily = cfg.font ? `"${cfg.font}", ${ytFont}` : ytFont;
      fit();
      onSize();
    }
    function show(cap, below = "") {
      const next = cap ? cap.line : null, vn = next ? below : "";
      const fresh = vn !== sub;
      if (fresh) {
        sub = vn;
        viText.textContent = vn;
        vi.replaceChildren(...vn ? [viText] : []);
      }
      if (next !== line) {
        line = next;
        on = -1;
        endDrag();
        row.classList.remove("look");
        const span = (cls, t) => {
          const s = document.createElement("span");
          s.className = cls;
          s.textContent = t;
          return s;
        };
        words = line ? line.words.map((w) => span("w", w.t)) : [];
        gaps = words.slice(1).map(() => span("sp", " "));
        text.replaceChildren(...words.flatMap((w, i2) => gaps[i2] ? [w, gaps[i2]] : [w]));
        if (line) layout();
        else reveal();
      } else if (fresh) layout();
      const i = cap ? cap.i : -1;
      if (i === on) return;
      if (words[on]) words[on].classList.remove("on");
      if (words[i]) words[i].classList.add("on");
      on = i;
    }
    function look(els) {
      const a = els ? words.indexOf(els[0]) : -1, z = els ? a + els.length - 1 : -1;
      const mark = (el, i, last) => {
        el.classList.toggle("look", a >= 0 && i >= a && i <= last);
      };
      words.forEach((w, i) => {
        mark(w, i, z);
        w.classList.toggle("a", i === a);
        w.classList.toggle("z", i === z);
      });
      gaps.forEach((g, i) => mark(g, i, z - 1));
      row.classList.toggle("look", a >= 0);
    }
    function nearest(x, y) {
      const far = (w) => {
        const r = w.getBoundingClientRect();
        return Math.max(r.top - y, y - r.bottom, 0) * 4 + Math.max(r.left - x, x - r.right, 0);
      };
      return words.reduce((best, w, i) => {
        const d = far(w);
        return d < best.d ? { d, i } : best;
      }, { d: Infinity, i: 0 }).i;
    }
    const range = () => words.slice(Math.min(drag.from, drag.to), Math.max(drag.from, drag.to) + 1);
    function onDrag(e) {
      if (!(e.buttons & 1)) return onDrop();
      const i = nearest(e.clientX, e.clientY);
      if (i === drag.to) return;
      drag.to = i;
      onPick(range(), false);
    }
    function onDrop() {
      const els = range();
      endDrag();
      const eat = (e) => {
        if (!e.composedPath().includes(host)) {
          e.stopImmediatePropagation();
          e.preventDefault();
        }
      };
      window.addEventListener("click", eat, true);
      setTimeout(() => window.removeEventListener("click", eat, true), 0);
      onPick(els, true);
    }
    function endDrag() {
      drag = null;
      row.classList.remove("drag");
      window.removeEventListener("mousemove", onDrag, true);
      window.removeEventListener("mouseup", onDrop, true);
    }
    const wordOf = (e) => e.target && e.target.classList && e.target.classList.contains("w") ? e.target : null;
    root.addEventListener("mousemove", (e) => {
      const w = wordOf(e);
      if (w && w !== over) {
        over = w;
        if (!drag) onWord(w);
      }
    });
    root.addEventListener("mouseout", (e) => {
      if (over && wordOf(e) === over) {
        over = null;
        onLeave();
      }
    });
    root.addEventListener("mousedown", (e) => {
      const i = words.indexOf(wordOf(e));
      if (e.button || i < 0 || !onPress()) return;
      e.preventDefault();
      drag = { from: i, to: i };
      row.classList.add("drag");
      window.addEventListener("mousemove", onDrag, true);
      window.addEventListener("mouseup", onDrop, true);
    });
    for (const t of ["click", "dblclick", "mousedown", "mouseup", "pointerdown", "pointerup"]) root.addEventListener(t, (e) => e.stopPropagation());
    const watch = new ResizeObserver(() => layout());
    player2.append(host);
    watch.observe(player2);
    layout();
    return {
      host,
      show,
      look,
      get words() {
        return words;
      },
      style(c) {
        cfg = { font: c.dubCapFont, size: c.dubCapSize, align: c.dubCapAlign, en: c.dubCapEn, vi: c.dubCapVi };
        layout();
      },
      /** Mép trên của phụ đề cách đáy trình phát bao nhiêu (tính sẵn vài dòng cho đỡ nhảy) */
      get top() {
        return bottom + Math.max(line ? box.offsetHeight : 0, px * (cfg.en && cfg.vi ? 4.7 : 3.3));
      },
      /** Chỗ đặt hộp dịch cho các từ này; null nếu phụ đề đang ẩn */
      rect(els) {
        const b = box.getBoundingClientRect(), r = els.map((w) => w.getBoundingClientRect()).filter((x) => x.width);
        if (!b.width) return null;
        return { left: r.length ? Math.min(...r.map((x) => x.left)) : b.left, right: r.length ? Math.max(...r.map((x) => x.right)) : b.right, top: b.top, bottom: b.bottom, above: true };
      },
      remove() {
        endDrag();
        watch.disconnect();
        host.remove();
      }
    };
  }

  // src/features/youtube/caption-layer.js
  var DWELL = 180;
  var LEAVE = 450;
  var GONE = 200;
  function createCaptionLayer({ v, dictionary: dictionary2, canOpen, onFreeze, onThaw, onEmpty, onSize }) {
    let dwell = 0, shown = null;
    let look = null;
    const ready = () => canOpen() && dictionary2.mode !== "more";
    const pinned = () => !!look && look.pin && !!dictionary2.mode;
    const near = (path) => path.includes(cap.host) || !!dictionary2.host && path.includes(dictionary2.host);
    const cap = createCaption({
      player: player(),
      onWord(w) {
        clearTimeout(dwell);
        dwell = setTimeout(() => {
          if (!pinned()) open([w]);
        }, DWELL);
      },
      onLeave() {
        clearTimeout(dwell);
      },
      onPress() {
        clearTimeout(dwell);
        if (!ready()) return false;
        freeze();
        look.drag = true;
        return true;
      },
      onPick(els, done) {
        if (!look) return;
        if (!done) {
          dictionary2.close();
          cap.look(els);
          return;
        }
        look.drag = false;
        open(els, els.length > 1);
      },
      onSize
    });
    const showNative = hideNativeCaptions();
    function freeze() {
      if (look) return;
      look = { els: [], pin: false, drag: false, down: false, resume: !v.paused, out: 0, gone: 0 };
      onFreeze();
      if (look.resume) v.pause();
    }
    function open(els, pin = false) {
      if (!ready() || !els.length || !els[0].isConnected) return;
      if (look && dictionary2.mode && look.els.length === els.length && look.els[0] === els[0]) return;
      const text = (pin ? barePhrase : bareWord)(els.map((w) => w.textContent).join(" "));
      if (!text) {
        if (look && !dictionary2.mode) end();
        return;
      }
      freeze();
      Object.assign(look, { els, pin, out: 0, gone: 0 });
      cap.look(els);
      dictionary2.quick(text, shown ? shown.unit.en : "", cap.rect(els));
    }
    function end() {
      const { resume } = look;
      look = null;
      dictionary2.close();
      cap.look(null);
      onThaw(resume);
    }
    function openLine() {
      if (!ready() || pinned()) return;
      if (shown) open(cap.words, true);
      else onEmpty();
    }
    function onMove(e) {
      if (!look) return;
      look.out = near(e.type === "mousemove" ? e.composedPath() : []) ? 0 : look.out || Date.now();
    }
    function onButton(e) {
      if (look && !e.button) look.down = e.type === "mousedown";
    }
    function onClick(e) {
      if (!look || !look.pin || dictionary2.mode === "more" || near(e.composedPath())) return;
      swallowVideoClick(e);
      end();
    }
    const listeners = [[document, "mousemove", onMove], [document, "click", onClick], [document, "mousedown", onButton], [document, "mouseup", onButton]];
    for (const [target, type, fn] of listeners) target.addEventListener(type, fn, true);
    document.documentElement.addEventListener("mouseleave", onMove);
    dictionary2.onLine(openLine);
    return {
      get looking() {
        return !!look;
      },
      /** Mép trên của phụ đề, tính từ đáy trình phát */
      get top() {
        return cap.top;
      },
      style: (cfg) => cap.style(cfg),
      /** Đang tra từ thì giữ nguyên dòng */
      show(line, vi) {
        if (look) return;
        shown = line;
        cap.show(line, vi);
      },
      /** Đã tra xong chưa: rời chuột khỏi từ và hộp dịch, hoặc tự đóng hộp. Đang xem Chi tiết / lưu từ thì cứ chờ */
      settle() {
        const { mode } = dictionary2, now = Date.now();
        look.gone = mode ? 0 : look.gone || now;
        if (mode === "more" || look.drag || look.down) return false;
        if (mode ? look.pin || !look.out || now - look.out < LEAVE : now - look.gone < GONE) return false;
        end();
        return true;
      },
      /** Thôi tra. resume: ghi đè việc có phát tiếp hay không */
      end({ resume } = {}) {
        if (!look) return;
        if (resume !== void 0) look.resume = resume;
        end();
      },
      resumeAfter() {
        if (look) look.resume = true;
      },
      /** Gỡ hết. Trả true nếu video đang dừng chỉ vì tra từ */
      remove() {
        clearTimeout(dwell);
        dictionary2.onLine(null);
        for (const [target, type, fn] of listeners) target.removeEventListener(type, fn, true);
        document.documentElement.removeEventListener("mouseleave", onMove);
        if (look) dictionary2.close();
        cap.remove();
        showNative();
        return !!look && look.resume;
      }
    };
  }

  // src/features/youtube/clip-voice.js
  function playClip(clip, { rate, volume, pos = clip.a, on }) {
    const audio = new Audio(clip.url), timers = [];
    let live = true, started = false;
    const later = (fn, ms) => timers.push(setTimeout(() => {
      if (live) fn();
    }, ms));
    function close() {
      live = false;
      timers.forEach(clearTimeout);
      audio.pause();
      audio.removeAttribute("src");
    }
    const end = (fn) => (...args) => {
      if (live) {
        close();
        fn(...args);
      }
    };
    const done = end(on.done), failed = end(on.failed);
    audio.defaultPlaybackRate = audio.playbackRate = rate;
    audio.volume = volume;
    audio.currentTime = pos;
    audio.onplaying = () => {
      if (started || !live) return;
      started = true;
      on.start();
      later(done, (clip.z - pos) / rate * 1e3);
    };
    audio.onended = () => done();
    audio.onerror = () => failed(false);
    later(() => {
      if (!started) failed(false);
    }, 4e3);
    audio.play().catch((e) => failed(!!e && e.name === "NotAllowedError"));
    return {
      get at() {
        return audio.currentTime;
      },
      set volume(x) {
        audio.volume = x;
      },
      stop: close
    };
  }

  // src/core/dub/audio.js
  var SR = 16e3;
  function quietest(pcm, lo, hi) {
    const w = SR * 0.16 | 0, hop = SR * 0.02 | 0;
    let best = hi, low = Infinity;
    for (let a = Math.max(0, lo); a + w <= Math.min(hi, pcm.length); a += hop) {
      let e = 0;
      for (let i = a; i < a + w; i += 4) e += pcm[i] * pcm[i];
      if (e <= low) {
        low = e;
        best = a + (w >> 1);
      }
    }
    return best;
  }
  function silent(pcm) {
    const w = SR * 0.1 | 0;
    for (let a = 0; a < pcm.length; a += w) {
      let e = 0, n = 0;
      for (let i = a; i < Math.min(pcm.length, a + w); i += 2) {
        e += pcm[i] * pcm[i];
        n++;
      }
      if (n && Math.sqrt(e / n) > 4e-3) return false;
    }
    return true;
  }
  function voiced(pcm) {
    const w = SR * 0.02 | 0;
    let a = -1, z = -1;
    for (let p = 0; p < pcm.length; p += w) {
      let e = 0, n = 0;
      for (let i = p; i < Math.min(pcm.length, p + w); i++) {
        e += pcm[i] * pcm[i];
        n++;
      }
      if (Math.sqrt(e / n) > 8e-3) {
        if (a < 0) a = p;
        z = p + n;
      }
    }
    return a < 0 ? null : [Math.max(0, a / SR - 0.04), Math.min(pcm.length / SR, z / SR + 0.1)];
  }
  function wav(pcm) {
    const out = new DataView(new ArrayBuffer(44 + pcm.length * 2));
    const str = (p, t) => {
      for (let i = 0; i < t.length; i++) out.setUint8(p + i, t.charCodeAt(i));
    };
    str(0, "RIFF");
    out.setUint32(4, 36 + pcm.length * 2, true);
    str(8, "WAVEfmt ");
    out.setUint32(16, 16, true);
    out.setUint16(20, 1, true);
    out.setUint16(22, 1, true);
    out.setUint32(24, SR, true);
    out.setUint32(28, SR * 2, true);
    out.setUint16(32, 2, true);
    out.setUint16(34, 16, true);
    str(36, "data");
    out.setUint32(40, pcm.length * 2, true);
    for (let i = 0; i < pcm.length; i++) out.setInt16(44 + i * 2, Math.max(-1, Math.min(1, pcm[i])) * 32767, true);
    return new Uint8Array(out.buffer);
  }

  // src/core/util/bytes.js
  function bufToB64(buf) {
    const bytes = new Uint8Array(buf);
    let s = "";
    const step = 32768;
    for (let i = 0; i < bytes.length; i += step) {
      s += String.fromCharCode.apply(null, bytes.subarray(i, i + step));
    }
    return btoa(s);
  }
  var b64ToBytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

  // src/features/youtube/ear.js
  var FIRST = 12e3;
  var CHUNK = 3e4;
  var AHEAD = 75e3;
  var SOON = 8e3;
  var EDGE = 30;
  function createEar({ send, fetchAudio: fetchAudio2, videoId: videoId2, short = false, v, by, saved = [], onUnits, onFail }) {
    let ids = 0, busy = false, dead = false, english = false, fails = 0, waitUntil = 0, dryAt = 0, saveTimer = 0;
    const regions = [];
    const unit = (s, d, en, w) => ({ id: ++ids, s, d, en, w, max: Math.min(700, charBudget(d - innerStops(en) * PAUSE)) });
    for (const r of Array.isArray(saved) ? saved : []) {
      if (!Array.isArray(r) || !(r[1] > r[0]) || !Array.isArray(r[2])) continue;
      if (r[2].length) english = true;
      regions.push({ a: r[0], b: r[1], tail: [], units: r[2].filter((u) => Array.isArray(u) && u[1] > 0 && typeof u[2] === "string").map((u) => unit(u[0], u[1], u[2].slice(0, 800), Array.isArray(u[3]) ? u[3].map((x) => u[0] + x) : void 0)) });
    }
    const total = () => Number.isFinite(v.duration) ? v.duration * 1e3 : Infinity;
    const at = (t) => regions.find((r) => r.a - EDGE <= t && t < r.b);
    const publish = () => onUnits(regions.flatMap((r) => r.units).sort((x, y) => x.s - y.s));
    function nextGap(now) {
      let from = now;
      for (let r = at(from); r; r = at(from)) from = r.b;
      const wall = Math.min(total(), ...regions.filter((r) => r.a > from).map((r) => r.a));
      return { from, wall };
    }
    function settle2(r, all) {
      const got = settle(r.tail, r.b, all);
      r.tail = got.rest;
      if (!got.units.length) return;
      r.units.push(...got.units.map((u) => unit(u.s, u.d, u.en, u.w)));
      publish();
      save();
    }
    function save() {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(flush, 2500);
    }
    function flush() {
      if (!saveTimer) return;
      clearTimeout(saveTimer);
      saveTimer = 0;
      const out = regions.map((r) => [Math.round(r.a), Math.round(r.tail.length ? r.tail[0].s : r.b), r.units.map((u) => [u.s, Math.round(u.d * 100) / 100, u.en, ...u.w ? [u.w.map((x) => x - u.s)] : []])]).filter((r) => r[1] > r[0]);
      send({ type: "dubHeardSave", videoId: videoId2, short, by, regions: out });
    }
    async function decode(b64) {
      const buf = await new OfflineAudioContext(1, 1, SR).decodeAudioData(b64ToBytes(b64).buffer);
      const out = new Float32Array(buf.getChannelData(0));
      if (buf.numberOfChannels > 1) {
        const r = buf.getChannelData(1);
        for (let i = 0; i < out.length; i++) out[i] = (out[i] + r[i]) / 2;
      }
      return out;
    }
    async function hear(from, wall, now) {
      const soon = from - now < SOON, want = soon ? FIRST : CHUNK;
      const got = await fetchAudio2(videoId2, from, Math.min(wall, from + want));
      if (dead || got.status !== "ok" || typeof got.b64 !== "string" || !(got.t1 > from) || !(got.t0 <= from + 100)) return false;
      const end = Math.min(got.t1, wall), len = end - from;
      const last = got.stop || end >= wall - 400;
      if (!last && len < (soon ? 3e3 : from - now > 25e3 ? CHUNK * 0.8 : 9e3)) return false;
      const all = await decode(got.b64);
      const k = (ms) => Math.round(ms / 1e3 * SR);
      const head = k(Math.max(0, from - got.t0)), tail = Math.min(all.length, head + k(Math.min(len, want)));
      const whole = last && len <= want;
      const cut = whole ? tail : quietest(all, tail - k(Math.min(4e3, len * 0.4)), tail);
      const pcm = all.subarray(head, cut);
      if (pcm.length < SR * 0.3 && !whole) return false;
      const b = whole ? wall - end <= 400 ? wall : end : from + pcm.length / SR * 1e3;
      let words = [];
      if (pcm.length >= SR * 0.3 && !silent(pcm)) {
        const r2 = await send({ type: "dubListen", wav: bufToB64(wav(pcm)), detect: !english });
        if (dead) return true;
        if (!r2 || !r2.ok) throw Object.assign(new Error(r2 && r2.error || "Không nghe được tiếng của video."), { code: r2 && r2.code });
        words = (Array.isArray(r2.words) ? r2.words : []).filter((w) => w && typeof w.t === "string" && Number.isFinite(w.s)).map((w) => ({ t: w.t, s: Math.round(from + w.s) }));
        if (!english && words.length >= 5) {
          if (/^en/i.test(r2.lang || "en")) english = true;
          else if (r2.sure >= 0.6) throw Object.assign(new Error("not-english"), { code: "not-english" });
          else words = [];
        }
      }
      fails = 0;
      let r = regions.find((x) => Math.abs(x.b - from) < EDGE);
      if (!r) {
        r = { a: from, b: from, tail: [], units: [] };
        regions.push(r);
        regions.sort((x, y) => x.a - y.a);
      }
      r.b = b;
      r.tail.push(...words);
      settle2(r, whole);
      save();
      return true;
    }
    async function run(now) {
      const { from, wall } = nextGap(now);
      if (from >= total() - 400 || from - now > AHEAD) return;
      busy = true;
      try {
        if (await hear(from, wall, now)) dryAt = 0;
        else {
          waitUntil = Date.now() + 500;
          if (from - now < 1e3) dryAt = dryAt || Date.now();
          else dryAt = 0;
        }
      } catch (e) {
        if (dead) return;
        if (["auth", "no-key", "credit", "config", "not-english"].includes(e.code) || ++fails >= 3) return onFail(e.code || "network", e.message);
        waitUntil = Date.now() + 1500 * fails;
      } finally {
        busy = false;
      }
    }
    if (regions.length) setTimeout(() => {
      if (!dead) publish();
    }, 0);
    return {
      /** Gọi đều trong lúc xem: nghe tiếp nếu cần, chốt phần đuôi khi sắp phát tới */
      step(now) {
        if (dead) return;
        const r = at(now);
        if (r && r.tail.length && r.tail[0].s - now < (busy ? 4e3 : 1e4)) {
          const more = r.b < total() - 400 && !regions.some((x) => x !== r && Math.abs(x.a - r.b) < EDGE);
          if (!more || r.tail[0].s - now < 4e3) settle2(r, true);
        }
        if (!busy && Date.now() >= waitUntil) run(now);
      },
      /** Đã biết hết lời quanh mốc này chưa */
      ready(now) {
        const r = at(now);
        return now >= total() - 400 || !!r && !(r.tail.length && r.tail[0].s <= now + 300);
      },
      /** Chờ tiếng ở chỗ đang xem quá lâu mà trình phát không đưa */
      get dry() {
        return dryAt ? Date.now() - dryAt : 0;
      },
      stop() {
        dead = true;
        flush();
      }
    };
  }

  // src/features/youtube/edge-voice.js
  var SLOW_MS = 2500;
  var LOST_MS = 6e3;
  function createEdgeVoice() {
    let cps = CPS;
    let lag = 0.6;
    return {
      get cps() {
        return cps;
      },
      get lag() {
        return lag;
      },
      /**
       * on: start(); slow(): chờ lâu chưa có tiếng; done(); broken(mã lỗi, đã nghe được chữ nào chưa)
       * Trả { tail: đang ở từ cuối, at: vị trí chữ đang đọc, stop() }
       */
      say(text, { voice, rate, volume, on }) {
        const utt = new SpeechSynthesisUtterance(text);
        utt.voice = voice;
        utt.lang = "vi-VN";
        utt.rate = rate;
        utt.volume = volume;
        const askedAt = performance.now(), last = lastWordAt(text), timers = [];
        let live = true, started = 0, tail = false, ch = 0, firstWord = 0, lastWord = 0;
        const later = (fn, ms) => timers.push(setTimeout(() => {
          if (live) fn();
        }, ms));
        function close() {
          live = false;
          timers.forEach(clearTimeout);
          speechSynthesis.cancel();
        }
        function finish() {
          if (!live) return;
          close();
          const sec = (lastWord - firstWord) / 1e3 * rate - innerStops(text) * PAUSE;
          if (ch > 30 && sec > 1.2) cps = Math.min(20, Math.max(11, cps * 0.8 + ch / sec * 0.2));
          on.done();
        }
        function broken(code) {
          if (!live) return;
          close();
          on.broken(code, !!lastWord);
        }
        utt.onstart = () => {
          if (!live || started) return;
          started = performance.now();
          on.start();
          lag = lag * 0.7 + Math.min(1.5, (started - askedAt) / 1e3) * 0.3;
          const est = (text.length / cps + (innerStops(text) + 1) * PAUSE) / rate;
          later(finish, est * 2200 + 4e3);
        };
        utt.onboundary = (e) => {
          if (!live) return;
          lastWord = performance.now();
          if (!firstWord) firstWord = lastWord;
          ch = e.charIndex;
          if (ch >= last && !tail) {
            tail = true;
            later(finish, (text.length - last) / cps / rate * 1e3 + 180);
          }
        };
        utt.onend = finish;
        utt.onerror = (e) => broken(e.error);
        later(() => {
          if (!started) on.slow();
        }, SLOW_MS);
        later(() => {
          if (!started) broken("timeout");
        }, LOST_MS);
        speechSynthesis.speak(utt);
        return {
          get tail() {
            return tail;
          },
          get at() {
            return ch;
          },
          stop: close
        };
      }
    };
  }

  // src/features/youtube/line-translator.js
  var WINDOW = 60;
  var BATCH = 15;
  var FIRST2 = 4;
  var STALL = 7e3;
  var SOON2 = 3e4;
  var MAX_FAILS = 8;
  var FATAL = ["auth", "no-key", "notfound"];
  function createLineTranslator({ stream, meta, onRows, onFail, onFatal }) {
    const vi = /* @__PURE__ */ new Map();
    const dead = /* @__PURE__ */ new Set();
    const asked = /* @__PURE__ */ new Map(), retried = /* @__PURE__ */ new Set(), runs = /* @__PURE__ */ new Set();
    let first = true, size = BATCH, fails = 0, error = "", waitUntil = 0, over = false;
    function busy(now) {
      let n = 0;
      for (const run of runs) {
        if (!run.slow && Date.now() - run.at > STALL && run.units.some((u) => !vi.has(u.id) && u.s < now + SOON2)) {
          run.slow = true;
          for (const u of run.units) if (asked.get(u.id) === run) asked.delete(u.id);
        }
        if (!run.slow) n++;
      }
      return n;
    }
    function close(run) {
      if (run.over) return false;
      run.over = true;
      runs.delete(run);
      for (const u of run.units) if (!vi.has(u.id) && asked.get(u.id) === run) asked.delete(u.id);
      if (run.call) run.call.cancel();
      return true;
    }
    function take(run, rows) {
      if (!Array.isArray(rows)) return;
      run.at = Date.now();
      run.got = true;
      for (const r of rows) if (r && typeof r.vi === "string" && r.vi && !vi.has(r.id) && run.units.some((u) => u.id === r.id)) vi.set(r.id, r.vi.slice(0, 1e3));
      for (const x of [...runs]) if (x.slow && x.units.every((u) => vi.has(u.id))) close(x);
      if (!over) onRows();
    }
    function finish(run, r) {
      if (!close(run) || over) return;
      const { units } = run;
      if (r && r.ok) {
        fails = 0;
        size = BATCH;
        take(run, r.t);
        for (const u of units) {
          if (vi.has(u.id) || asked.has(u.id)) continue;
          if (retried.has(u.id)) dead.add(u.id);
          else retried.add(u.id);
        }
        if (!over) onRows();
        return;
      }
      const { code, error: why } = r || { code: "network", error: "Mất kết nối với extension." };
      if (FATAL.includes(code)) return onFatal(why || "Không gọi được AI.");
      if (units.every((u) => vi.has(u.id) || asked.has(u.id))) return;
      fails = run.got ? 1 : fails + 1;
      const bad = code === "parse";
      if (bad && units.length === 1) dead.add(units[0].id);
      if (bad) size = Math.ceil(units.length / 2);
      error = why || "Không gọi được AI để dịch.";
      waitUntil = Date.now() + (bad ? 500 : 2e3 * fails);
      onFail();
    }
    function start(units, before) {
      const run = { units, call: null, over: false, at: Date.now(), slow: false, got: false };
      for (const u of units) asked.set(u.id, run);
      runs.add(run);
      const prev = before.filter((u) => vi.has(u.id)).map((u) => ({ en: u.en, vi: vi.get(u.id) }));
      run.call = stream(
        { type: "aiDubBatch", ...meta(), prev, items: units.map((u) => ({ id: u.id, en: u.en, max: u.max })) },
        (part) => {
          if (!run.over) take(run, part.t);
        },
        { resend: false }
      );
      run.call.then((r) => finish(run, r));
    }
    return {
      vi,
      dead,
      /** Câu này đã rõ kết quả chưa: có bản dịch, hoặc biết chắc không dịch được */
      settled: (id) => vi.has(id) || dead.has(id),
      get failing() {
        return fails > 0;
      },
      get gaveUp() {
        return fails >= MAX_FAILS;
      },
      get error() {
        return error;
      },
      /** Người xem dừng một lúc rồi xem tiếp: cho AI cơ hội mới */
      forgive() {
        if (fails >= MAX_FAILS) fails = 0;
      },
      /** Gọi đều: xin dịch phần kế nếu bản dịch chỉ còn đi trước chưa tới `lead` giây */
      pump({ units, next, now, lead, rate }) {
        if (busy(now) >= 2 || runs.size >= 4 || fails >= MAX_FAILS || Date.now() < waitUntil) return;
        const sec = 1e3 * Math.max(1, rate);
        const lacks = (u) => !vi.has(u.id) && !asked.has(u.id) && !dead.has(u.id);
        let i = next;
        while (i < units.length && !lacks(units[i])) i++;
        const from = units[i], at = i;
        if (!from || from.s > now + lead * sec) return;
        const todo = [], most = Math.min(size, first ? FIRST2 : BATCH);
        while (i < units.length && todo.length < most && units[i].s < from.s + WINDOW * sec && lacks(units[i])) todo.push(units[i++]);
        first = false;
        start(todo, units.slice(Math.max(0, at - 3), at));
      },
      /** Vừa tua: bỏ các lượt không còn đoạn nào gần chỗ mới */
      dropFar(now, lead) {
        const a = now - 5e3, z = now + (lead + WINDOW) * 1e3;
        for (const run of [...runs]) if (!run.units.some((u) => u.s >= a && u.s <= z)) close(run);
      },
      stop() {
        over = true;
        for (const run of [...runs]) close(run);
      }
    };
  }

  // src/features/youtube/server-voice.js
  var AHEAD2 = 9e4;
  var SIGHT = 18e4;
  var VI_EN = 1.05;
  var SPARE = 1.15;
  var MANY = 2;
  var KEEP = 9e4;
  var REST = 6e4;
  var STOP2 = ["auth", "config", "no-key", "notfound"];
  function createServerVoice({ send, onReady, onTrouble }) {
    const clips = /* @__PURE__ */ new Map();
    const tries = /* @__PURE__ */ new Map();
    let busy = 0, dead = false, off = "", until = 0, rests = 0, fails = 0, ill = false;
    let spent = 0, chars = 0, last = 0;
    const pace = () => chars ? spent / chars : 0;
    const since = (c) => Date.now() - Math.max(c.at, last);
    function measure(clip) {
      spent = spent * 0.8 + since(clip);
      chars = chars * 0.8 + clip.n;
    }
    async function open(r, text) {
      const bytes = b64ToBytes(r.b64), url = URL.createObjectURL(new Blob([bytes], { type: r.type }));
      try {
        const pcm = (await new OfflineAudioContext(1, 1, SR).decodeAudioData(bytes.buffer)).getChannelData(0);
        const span = voiced(pcm);
        if (!span || span[1] - span[0] > text.length / CPS * 2.5 + 3) throw new Error("bad");
        return { url, a: span[0], z: span[1] };
      } catch (e) {
        URL.revokeObjectURL(url);
        return null;
      }
    }
    function rest(ms, error) {
      until = Date.now() + ms;
      fails = 0;
      onTrouble(error, false);
    }
    async function make2(u, text) {
      const clip = { state: "busy", s: u.s, at: Date.now(), n: text.length }, t = tries.get(u.id) || { n: 0, at: 0 };
      clips.set(u.id, clip);
      busy++;
      const r = await send({ type: "dubTts", text, fresh: !!t.bad }) || { ok: false, code: "network", error: "Mất kết nối với extension." };
      if (r.ok && !r.saved) measure(clip);
      last = Date.now();
      const got = r.ok && !dead ? await open(r, text) : null;
      busy--;
      if (dead) {
        if (got) URL.revokeObjectURL(got.url);
        return;
      }
      if (got) {
        Object.assign(clip, got, { state: "ok" });
        rests = fails = 0;
        ill = false;
        return onReady();
      }
      clips.delete(u.id);
      if (STOP2.includes(r.code)) {
        off = r.error;
        return onTrouble(off, true);
      }
      if (r.code === "quota") {
        if (Date.now() >= until) rest(Math.max((r.wait || 0) * 1e3, Math.min(6e5, REST * 2 ** rests++)), r.error);
        return onReady();
      }
      if (t.n) clips.set(u.id, { state: "bad", s: u.s });
      else tries.set(u.id, { n: 1, at: Date.now() + 1200, bad: r.ok });
      if (fails >= 1) ill = true;
      if (++fails >= 4) rest(3e4, r.error || "Máy chủ TTS trả âm thanh hỏng.");
      onReady();
    }
    return {
      /**
       * Gọi đều: tạo trước các đoạn đã dịch, tính từ đoạn sắp đọc. skip: các đoạn AI không dịch được.
       * late: đang phát tiếng gốc, không chờ ai, nên bỏ qua các câu chắc chắn tạo không kịp
       */
      feed(units, next, vi, now, skip, late) {
        if (dead || off) return;
        for (const [id, c] of clips) if (c.url && (c.s < now - KEEP || c.s > now + AHEAD2 * 4)) {
          URL.revokeObjectURL(c.url);
          clips.delete(id);
        }
        if (Date.now() < until) return;
        for (let i = next; i < units.length && busy < MANY && units[i].s < now + AHEAD2; i++) {
          const u = units[i], t = tries.get(u.id);
          if (!vi.has(u.id)) {
            if (skip.has(u.id)) continue;
            break;
          }
          if (late && !clips.has(u.id) && u.s < now + vi.get(u.id).length * pace() * (busy + 1)) continue;
          if (!clips.has(u.id) && !(t && Date.now() < t.at)) make2(u, vi.get(u.id));
        }
      },
      /** 'ok': phát được ngay; 'soon': đang tạo hoặc sắp tạo; 'no': máy chủ không lo được câu này */
      status(id) {
        const c = clips.get(id);
        if (c) return c.state === "ok" ? "ok" : c.state === "busy" ? "soon" : "no";
        return off || Date.now() < until ? "no" : "soon";
      },
      /**
       * Còn phải chờ thêm bao lâu (ms) thì từ đây đọc liền được mà không hụt câu nào. 0: đọc luôn được.
       * Cộng dồn thời gian tạo từng câu rồi so với lúc câu đó phải đọc.
       */
      short(units, next, vi, now, skip, rate) {
        let work = 0, need = 0;
        for (let i = next; i < units.length && units[i].s < now + SIGHT; i++) {
          const u = units[i], c = clips.get(u.id);
          if (skip.has(u.id) || c && c.state !== "busy") continue;
          const all = (vi.has(u.id) ? vi.get(u.id).length : Math.min(u.max, u.en.length * VI_EN)) * pace() * SPARE;
          work += c ? Math.max(0, all - since(c)) : all;
          need = Math.max(need, work - (u.s - now) / rate);
        }
        return need;
      },
      /** Máy chủ hỏng liên tục, hoặc im quá lâu so với tốc độ thường ngày của nó: đừng chờ nữa */
      get stuck() {
        if (ill) return true;
        for (const c of clips.values()) if (c.state === "busy" && since(c) > (chars ? Math.max(7e3, c.n * pace() * 3) : 15e3)) return true;
        return false;
      },
      clip: (id) => clips.get(id),
      get off() {
        return off;
      },
      get resting() {
        return Date.now() < until;
      },
      stop() {
        dead = true;
        for (const c of clips.values()) if (c.url) URL.revokeObjectURL(c.url);
        clips.clear();
      }
    };
  }

  // src/features/youtube/transcript.js
  var NOT_ENGLISH = "Video này không nói tiếng Anh nên chưa dịch được.";
  var ASK_LISTEN = "Video này không có phụ đề tiếng Anh. Cho Deepgram nghe tiếng video để dịch? Khoảng 0,3 USD cho mỗi giờ video, trừ vào tài khoản Deepgram của bạn.";
  var EARS = {
    deepgram: { name: "Deepgram", ready: (caps) => !!caps.deepgram, missing: "Chưa có key Deepgram.", fix: "Nhập key Deepgram hoặc đặt máy chủ nghe của bạn" },
    server: { name: "Máy chủ của bạn", ready: (caps) => !!caps.stt, missing: "Chưa cấu hình máy chủ nghe.", fix: "Cấu hình xong máy chủ nghe", free: true }
  };
  var readyEars = (caps) => Object.keys(EARS).filter((id) => EARS[id].ready(caps));
  function sourceOptions(caps) {
    const ears = readyEars(caps);
    return [["youtube", "Phụ đề YouTube"], ...ears.length ? [["auto", "Tự chọn"]] : [], ...ears.map((id) => [id, EARS[id].name])];
  }
  function sourceOf({ dubSource, dubEar }, caps) {
    if (dubSource === "youtube" || !EARS[dubEar].ready(caps)) return "youtube";
    return dubSource === "auto" ? "auto" : dubEar;
  }
  function sourcePatch(id, { dubEar }, caps) {
    if (id === "youtube") return { dubSource: "youtube" };
    if (id === "auto") return { dubSource: "auto", dubEar: EARS[dubEar].ready(caps) ? dubEar : readyEars(caps)[0] || dubEar };
    return { dubSource: "listen", dubEar: id };
  }
  function sourceHint(cfg, caps) {
    if (!readyEars(caps).length) return "Thêm key Deepgram hoặc máy chủ nghe của bạn trong cài đặt thì chọn được ở đây, để nghe tiếng video thay phụ đề.";
    const { name } = EARS[sourcePatch("auto", cfg, caps).dubEar];
    return `Tự chọn: có phụ đề của kênh thì dùng, còn lại thì nghe bằng ${name}.${caps.deepgram ? " Deepgram tốn khoảng 0,3 USD mỗi giờ video." : ""}`;
  }
  var fault = (text, opts = {}) => ({ fault: text, ...opts });
  var skipKinds = (source) => ({ auto: ["asr"], listen: ["asr", "manual"] })[source] || [];
  var listensTo = (source, kind) => !kind || skipKinds(source).includes(kind);
  async function readTranscript({ captions, source, ear, videoId: videoId2, canListen, send, confirm, still }) {
    const { status, live, asr, body, kind = "" } = captions;
    if (live) return fault("Chưa hỗ trợ video phát trực tiếp.");
    if (status === "no-english" && asr) return fault(NOT_ENGLISH);
    if (status === "skipped" || status === "no-captions" || status === "no-english") {
      if (!canListen) return fault(`Video này không có phụ đề tiếng Anh. ${EARS[ear].fix} thì Vocab Lock nghe được tiếng của video.`, { settings: "dub" });
      const { by, regions: saved = [] } = await send({ type: "dubHeard", videoId: videoId2 }) || {};
      if (!still()) return null;
      const agreed = EARS[ear].free || source !== "youtube" || saved.length;
      if (!agreed && !await confirm(ASK_LISTEN, "Nghe video", "Thôi")) return null;
      return { listen: true, by, saved, kind };
    }
    if (status !== "ok") return fault("Không lấy được phụ đề. Tải lại trang rồi thử lại nhé.", { retry: true });
    const units = buildUnits(parseJson3(body));
    return units.length ? { units, kind } : fault("Phụ đề của video này không có lời thoại.");
  }

  // src/features/youtube/video-control.js
  function createVideoControl(v) {
    let volume = v.volume, setVolume = volume;
    let rate = v.playbackRate, setRate = rate;
    const same = (a, b, gap) => Math.abs(a - b) < gap;
    return {
      get now() {
        return v.currentTime * 1e3;
      },
      /** Tốc độ người xem chọn */
      get rate() {
        return rate;
      },
      /** Âm lượng cho giọng đọc: to hơn tiếng gốc để nghe rõ */
      get voiceVolume() {
        return Math.min(1, volume * 2);
      },
      /** Tiếng gốc còn bao nhiêu phần (1 = như người xem đặt) */
      original(part = 1) {
        v.volume = Math.min(1, Math.max(0, volume * part));
        setVolume = v.volume;
      },
      /** Tạm đổi tốc độ hình; bỏ trống thì về tốc độ của người xem */
      speed(x = rate) {
        if (!same(v.playbackRate, x, 4e-3)) v.playbackRate = x;
        setRate = v.playbackRate;
      },
      /** Sự kiện volumechange: true nếu là người xem chỉnh (lấy làm mức gốc mới) */
      volumeChanged() {
        if (same(v.volume, setVolume, 4e-3)) return false;
        volume = setVolume = v.volume;
        return true;
      },
      /** Sự kiện ratechange */
      rateChanged() {
        if (!same(v.playbackRate, setRate, 5e-3)) rate = setRate = v.playbackRate;
      },
      /** Hết quảng cáo: mức đang có là của người xem */
      adoptVolume() {
        volume = v.volume;
      },
      /** Trả lại như trước khi bật, trừ khi người xem vừa tự chỉnh */
      giveBack() {
        if (same(v.playbackRate, setRate, 5e-3)) v.playbackRate = rate;
        if (same(v.volume, setVolume, 5e-3)) v.volume = volume;
      }
    };
  }

  // src/features/youtube/session.js
  var TICK = 80;
  var LEAD2 = 40;
  var LEAD_TTS = 100;
  var HOLD_MAX = 8e3;
  var HOLD_MAX_EAR = 12e3;
  var FILL_MAX = 25e3;
  var LATE_MAX = 2;
  var LOOP_GAP = 0.3;
  var DRY_MAX = 2e4;
  var HOLD_TEXT = { translate: "Đang dịch…", listen: "Đang nghe video…", voice: "Đang tạo giọng đọc…", speech: "" };
  var RUNNING = "Đang thuyết minh tiếng Việt";
  var NO_AUDIO = "Không lấy được tiếng của video này. Tải lại trang rồi thử lại nhé.";
  var NO_VOICE = "Trình duyệt này không có giọng đọc tiếng Việt. Hãy mở video bằng Microsoft Edge, hoặc đặt máy chủ TTS riêng trong cài đặt.";
  var NO_SOUND = "Trình duyệt chưa cho phát tiếng. Bấm vào video một lần rồi bật lại nhé.";
  function createSession({ v, id, want, short, cfg, client, note, settingsBtn, dictionary: dictionary2, findVoice, onPaint, onGone, onFault, onVoiceFault, onDeaf }) {
    const { send } = client;
    const video = createVideoControl(v);
    const edge = createEdgeVoice();
    let caps = {}, info = { title: "", channel: "" };
    let ready = false, voiced2 = false, over = false, locked = false, ad = false;
    let units = [], next = 0;
    let cur = null;
    let rest = null;
    let hold = "", holdAt = 0;
    let open = false;
    let fill = true, fillSec = 0;
    let noHold = false;
    let selfPlay = false;
    let voice = null, server = null, serverRev = 0, serverTold = false, faults = 0, told = false;
    let ear = null, layer = null, status = "", timer = 0;
    let kind = "";
    let notice = "";
    const translator = createLineTranslator({
      stream: client.stream,
      meta: () => ({ videoId: id, short, ...info }),
      onRows: tick,
      onFail() {
        if (open) openOriginal();
      },
      onFatal: (error) => onFault(error, { settings: "dub" })
    });
    const { vi } = translator;
    const sayStart = (text) => notice ? note.say(notice, { ms: 1e4, buttons: [settingsBtn("dub")] }) : note.say(text, { ms: 4e3 });
    const captionsOff = () => !ear && cc.off;
    const lead = () => server ? LEAD_TTS : LEAD2;
    const relocate = () => {
      next = locate(units, video.now);
    };
    const originalPart = () => voiced2 ? cfg.dubOrigVolume / 100 : 1;
    const duck = () => video.original(originalPart());
    function holdFor(why) {
      if (hold) {
        hold = why;
        return;
      }
      hold = why;
      holdAt = Date.now();
      selfPlay = false;
      v.pause();
      if (HOLD_TEXT[why]) note.say(HOLD_TEXT[why]);
    }
    function wait(why) {
      if (open) return;
      if (!hold) {
        holdFor(why);
        return;
      }
      if (hold !== why) {
        hold = why;
        if (why === "voice") holdAt = Date.now();
        note.say(HOLD_TEXT[why]);
      }
      if (why !== "voice" && Date.now() - holdAt > (ear ? HOLD_MAX_EAR : HOLD_MAX)) {
        hold = "";
        openOriginal();
        playOn();
      }
    }
    function playOn() {
      selfPlay = true;
      v.play().catch(() => {
      });
    }
    function release() {
      if (!hold || locked) return;
      hold = "";
      if (!open) note.hide();
      playOn();
    }
    const aiTrouble = () => `${translator.error} Đang tự thử lại…`;
    const aiButtons = () => translator.failing ? [settingsBtn("dub")] : [];
    function openOriginal(why = translator.failing ? aiTrouble() : "Dịch chưa kịp, đang phát tiếng gốc…") {
      open = true;
      video.original();
      note.say(why, { buttons: aiButtons() });
    }
    function filling(t) {
      if (hold !== "voice" && !fill) return false;
      const held = hold === "voice" ? Date.now() - holdAt : 0;
      const left = Math.min(FILL_MAX - held, server.short(units, next, vi, t, translator.dead, video.rate));
      if (left <= 300 || server.stuck || server.resting || server.off || noHold) return fill = false;
      const sec = Math.ceil(left / 1e3);
      wait("voice");
      if (fillSec !== sec) note.say(`Đang tạo sẵn giọng đọc, còn khoảng ${fillSec = sec} giây…`);
      return true;
    }
    function tick() {
      if (over || !ready) return;
      if (!client.isAlive() || videoId() !== id || !v.isConnected) {
        onGone();
        return;
      }
      if (inAd()) {
        enterAd();
        return;
      }
      if (ad) {
        ad = false;
        video.adoptVolume();
        duck();
        relocate();
      }
      if (locked) return;
      if (layer.looking && !layer.settle()) {
        pump();
        return;
      }
      if (!voiced2) {
        follow();
        return;
      }
      if (v.paused && !hold) {
        pump();
        return;
      }
      if (v.seeking) return;
      const t = video.now;
      if (ear && (!v.muted || cfg.dubCapVi)) ear.step(t);
      if (over) return;
      pump();
      if (cur) keepPace(t);
      else readNext(t);
    }
    function enterAd() {
      if (ad) return;
      ad = true;
      cancelSpeech();
      rest = null;
      hold = "";
      note.hide();
      video.original();
      video.speed();
    }
    function keepPace(t) {
      const nx = units[next];
      const late = nx && t > nx.s + LATE_MAX * 1e3 * video.rate || v.loop && t > (v.duration - LOOP_GAP * video.rate) * 1e3;
      if (late && !hold && !noHold) holdFor("speech");
    }
    function readNext(t) {
      if (rest) {
        const r = rest;
        rest = null;
        if (Math.abs(t - r.t) < 1500 && !v.muted) {
          read(r.u, r.vi, t, { from: r.t, clip: r.clip, pos: r.pos });
          return;
        }
        next = locate(units, t);
      }
      if (hold === "speech") release();
      const u = units[next], quiet = v.muted, rate = video.rate;
      if (ear && !quiet && !(u && u.s <= t) && !ear.ready(t)) {
        if (ear.dry > DRY_MAX) deaf(NO_AUDIO);
        else wait("listen");
        return;
      }
      if (!u) {
        release();
        return;
      }
      if (hold && !quiet && !translator.settled(u.id) && u.s - t < 4e3) {
        wait("translate");
        return;
      }
      const made = server ? server.status(u.id) : "no";
      if (made === "ok" && !quiet && !open && t >= u.s - 60 && filling(t)) return;
      if (t < u.s - (made === "ok" ? 0.05 : Math.min(1, edge.lag)) * 1e3 * rate) {
        release();
        return;
      }
      if (quiet) {
        release();
        if (t > u.s) next++;
        return;
      }
      if (translator.dead.has(u.id)) {
        openOriginal("Có câu AI không dịch được, tạm phát tiếng gốc…");
        next++;
        return;
      }
      const due = t >= u.s - 60;
      const skipLate = () => {
        if (t > u.s + u.d * 500) next++;
      };
      const text = vi.get(u.id);
      if (!text) {
        if (translator.gaveUp) {
          onFault(translator.error, { retry: true });
          return;
        }
        if (open) skipLate();
        else if (hold || due) wait("translate");
        return;
      }
      const slow = made === "soon" && (server.resting || server.stuck);
      if (made === "soon" && !(voice && slow)) {
        if (open) skipLate();
        else if (slow) {
          openOriginal("Máy chủ TTS chưa trả lời, tạm phát tiếng gốc…");
          release();
        } else if ((hold || due) && !filling(t)) wait("voice");
        return;
      }
      if (made === "no" && !voice) {
        if (server.off) {
          onVoiceFault(server.off, { settings: "dub", retry: true });
          return;
        }
        openOriginal("Máy chủ TTS đang lỗi, tạm phát tiếng gốc…");
        release();
        next++;
        return;
      }
      if (open) {
        open = false;
        duck();
        note.hide();
      }
      release();
      read(u, text, t, { clip: made === "ok" ? server.clip(u.id) : null });
    }
    function follow() {
      const t = video.now;
      if (ear && !v.paused && !v.seeking) {
        ear.step(t);
        if (over) return;
        if (ear.dry > DRY_MAX) {
          deaf(NO_AUDIO);
          return;
        }
      }
      if (captionsOff()) return;
      next = playing(units, t);
      pump();
      const u = units[next], late = !!u && u.s <= t && !translator.settled(u.id);
      if (late && translator.gaveUp) {
        onFault(translator.error, { retry: true });
        return;
      }
      const text = late ? translator.failing ? aiTrouble() : "Đang dịch phụ đề…" : ear && !ear.ready(t) ? HOLD_TEXT.listen : "";
      if (text === note.text || note.text && note.text !== status) return;
      status = text;
      note.say(text, { buttons: late ? aiButtons() : [] });
    }
    function pump() {
      const now = video.now;
      if (server && !v.muted) server.feed(units, next, vi, now, translator.dead, open);
      translator.pump({ units, next, now, lead: lead(), rate: video.rate });
    }
    function read(u, text, t, { from = u.s, clip = null, pos = clip ? clip.a : 0, again = false } = {}) {
      next = units.indexOf(u) + 1;
      const nx = units[next], rate = video.rate;
      const plan = planSpeech({
        win: ((nx ? nx.s : u.s + u.d * 1e3) - from) / 1e3,
        rate,
        late: (t - from) / 1e3 / rate,
        fixed: cfg.dubRate,
        maxRate: cfg.dubMaxRate,
        ...clip ? { need: clip.z - pos, gap: 0.2 } : { vi: text, cps: edge.cps }
      });
      const one = cur = { u, vi: text, clip, voice: null, started: false, slow: false };
      noHold = false;
      video.speed(plan.video);
      const off = () => {
        cur = null;
      };
      const done = () => {
        off();
        faults = 0;
        video.speed();
        tick();
      };
      const start = () => {
        one.started = true;
        if (!told) {
          told = true;
          sayStart(RUNNING);
        } else if (one.slow) note.hide();
      };
      const opts = { rate: plan.voice, volume: video.voiceVolume };
      if (clip) {
        one.voice = playClip(clip, { ...opts, pos, on: {
          start,
          done,
          failed(blocked) {
            off();
            if (blocked) {
              onVoiceFault(NO_SOUND);
              return;
            }
            video.speed();
            if (voice) {
              read(u, text, video.now, { from });
              return;
            }
            openOriginal("Có câu không phát được, tạm phát tiếng gốc…");
            tick();
          }
        } });
        return;
      }
      one.voice = edge.say(text, { ...opts, voice, on: {
        start,
        done,
        slow() {
          one.slow = true;
          note.say("Đang chờ giọng đọc của Edge…");
        },
        broken(code, heard) {
          off();
          if (one.slow) note.hide();
          if (code === "not-allowed") {
            onVoiceFault(NO_SOUND);
            return;
          }
          if (!again && !heard) {
            read(u, text, video.now, { from, again: true });
            return;
          }
          if (++faults >= 3) {
            onVoiceFault("Mất kết nối giọng đọc của Edge. Kiểm tra mạng rồi bật lại nhé.", { retry: true });
            return;
          }
          video.speed();
          openOriginal("Giọng đọc của Edge đang trục trặc, tạm phát tiếng gốc…");
          tick();
        }
      } });
    }
    function cancelSpeech() {
      if (!cur) return;
      const one = cur;
      cur = null;
      one.voice.stop();
      if (one.slow && !one.started) note.hide();
      video.speed();
    }
    function keepRest() {
      if (!cur) return;
      const { u, vi: text, clip, voice: reader } = cur, t = video.now;
      if (clip) {
        const pos = Math.max(clip.a, reader.at - 0.25);
        rest = clip.z - pos < 0.5 ? null : { u, vi: text, t, clip, pos };
      } else rest = reader.tail ? null : { u, vi: text.slice(reader.at), t };
      cancelSpeech();
    }
    const ownServer = () => cfg.dubVoice === "tts" && !!caps.tts;
    async function canSpeak() {
      voice = voice || await findVoice(cfg.dubEdgeVoice, ownServer() ? 800 : 3e3);
      return !!voice || ownServer();
    }
    function pickVoice() {
      const rev = ownServer() ? caps.ttsRev || 1 : 0;
      if (rev === serverRev) return;
      if (server) server.stop();
      if (rest && rest.clip) rest = null;
      serverRev = rev;
      server = rev ? createServerVoice({
        send,
        onReady() {
          if (!over && hold === "voice") tick();
        },
        onTrouble(error, off) {
          if (over || !voice || serverTold && !off) return;
          serverTold = true;
          note.say(`${error} ${off ? "Đang đọc bằng giọng Edge." : "Tạm đọc bằng giọng Edge, lát nữa thử lại."}`, { ms: 8e3, buttons: [settingsBtn("dub")] });
        }
      }) : null;
    }
    async function voiceOn() {
      const can = await canSpeak();
      if (over || !want || voiced2) return;
      if (!can) {
        onVoiceFault(NO_VOICE, { settings: "dub" });
        return;
      }
      voiced2 = fill = true;
      noHold = false;
      faults = 0;
      status = "";
      pickVoice();
      relocate();
      if (!inAd()) duck();
      onPaint();
      sayStart(v.paused ? "Đã bật thuyết minh tiếng Việt. Bấm phát video để nghe." : RUNNING);
      tick();
    }
    function voiceOff() {
      want = false;
      if (voiced2) {
        const held = hold;
        cancelSpeech();
        if (server) server.stop();
        voiced2 = open = serverTold = false;
        server = rest = null;
        serverRev = 0;
        hold = "";
        if (!inAd()) duck();
        note.hide();
        if (held && layer.looking) layer.resumeAfter();
        else if (held && !locked) playOn();
      }
      onPaint();
    }
    const ON = {
      pause() {
        if (!hold && !ad && v.paused && !v.ended) keepRest();
      },
      play() {
        if (ad || v.paused) return;
        if (selfPlay) {
          selfPlay = false;
          return;
        }
        layer.end({ resume: false });
        translator.forgive();
        if (hold) {
          if (hold !== "speech") openOriginal();
          hold = "";
          noHold = true;
        }
      },
      seeking() {
        if (ad || inAd()) return;
        layer.end();
        const held = hold;
        cancelSpeech();
        hold = "";
        rest = null;
        fill = true;
        relocate();
        if (open) {
          open = false;
          duck();
        }
        note.hide();
        translator.dropFar(video.now, lead());
        if (held && !locked) playOn();
      },
      volumechange() {
        if (ad || inAd()) return;
        if (v.muted) cancelSpeech();
        if (!video.volumeChanged()) return;
        if (cur && cur.clip) cur.voice.volume = video.voiceVolume;
        if (!open) duck();
      },
      ratechange() {
        if (!ad) video.rateChanged();
      }
    };
    function paintCaption() {
      if (over || layer.looking) return;
      const line = captionsOff() || inAd() ? null : captionAt(units, video.now);
      layer.show(line, line && cfg.dubCapVi ? viAt(line, vi.get(line.unit.id)) : "");
    }
    function grow(list) {
      const mark = next ? units[next - 1].s : -1, i = list.findIndex((u) => u.s > mark);
      units = list;
      next = i < 0 ? list.length : i;
    }
    function deaf(text, opts) {
      if (kind) onDeaf(text);
      else onFault(text, opts);
    }
    function listen({ by, saved }) {
      return createEar({
        send,
        fetchAudio,
        videoId: id,
        short,
        v,
        by,
        saved,
        onUnits: (list) => {
          if (!over) grow(list);
        },
        onFail(code, error) {
          if (over) return;
          if (code === "not-english") deaf(kind ? "Deepgram không nghe ra tiếng Anh trong video này." : NOT_ENGLISH);
          else deaf(error || "Không nghe được tiếng của video.", { settings: ["auth", "no-key", "credit", "config", "notfound"].includes(code) ? "dub" : "" });
        }
      });
    }
    return {
      id,
      get ready() {
        return ready;
      },
      get voiced() {
        return voiced2;
      },
      get want() {
        return want;
      },
      get cfg() {
        return cfg;
      },
      get kind() {
        return kind;
      },
      /** Lời thoại đang lấy bằng cách nghe tiếng video, không phải từ phụ đề của YouTube */
      get listening() {
        return !!ear;
      },
      /** Mép trên của phụ đề, tính từ đáy trình phát; 0 khi chưa hiện */
      get captionTop() {
        return layer ? layer.top : 0;
      },
      captionsOff,
      canSpeak,
      noVoice: () => onFault(NO_VOICE, { settings: "dub" }),
      /** Dữ liệu ban đầu, trước khi có lời thoại */
      configure(d) {
        cfg = d.settings;
        caps = d.caps;
        locked = !!d.pendingQuiz;
      },
      /** Đã có lời thoại: { units, kind } hoặc { listen, by, saved, kind }. say: điều cần nói với người xem lúc bắt đầu */
      begin(transcript, { title, channel }, say = "") {
        kind = transcript.kind;
        notice = say;
        if (transcript.listen) ear = listen(transcript);
        else units = transcript.units;
        info = { title: String(title || "").slice(0, 200), channel: String(channel || "").slice(0, 100) };
        ready = true;
        onPaint();
        layer = createCaptionLayer({
          v,
          dictionary: dictionary2,
          onSize: note.place,
          canOpen: () => !over && !locked && !inAd(),
          onFreeze: keepRest,
          onThaw(resume) {
            if (hold) holdAt = Date.now();
            else if (resume && v.paused) playOn();
          },
          onEmpty: () => note.say("Lúc này không có lời thoại nào để dịch.", { ms: 3e3 })
        });
        layer.style(cfg);
        for (const [type, fn] of Object.entries(ON)) v.addEventListener(type, fn);
        timer = setInterval(() => {
          tick();
          paintCaption();
        }, TICK);
        if (want) {
          voiceOn();
          return;
        }
        sayStart("Đã bật phụ đề tiếng Việt, đang dịch…");
        tick();
      },
      /** Bật giọng; chưa sẵn sàng thì begin() lo sau */
      voiceOn() {
        want = true;
        onPaint();
        if (ready) voiceOn();
      },
      voiceOff,
      /** Vài mục cài đặt vừa đổi ngay trên trình phát */
      patch(p) {
        cfg = { ...cfg, ...p };
      },
      showCaptions() {
        if (layer) {
          layer.style(cfg);
          paintCaption();
        }
      },
      /** Tốc độ đọc vừa đổi: câu đang đọc cũng đổi theo ngay, đọc nốt phần còn lại ở tốc độ mới */
      restart() {
        if (!cur || !cur.clip && cur.voice.tail) return;
        keepRest();
        tick();
      },
      /** Cài đặt đổi từ nơi khác */
      configChanged(next2) {
        cfg = next2;
        onPaint();
        if (layer) layer.style(cfg);
        if (ready && !open && !inAd()) duck();
        if (voiced2) pickVoice();
        findVoice(cfg.dubEdgeVoice, 0).then((x) => {
          if (!over && x) voice = x;
        });
      },
      capsChanged(c) {
        if (!ready) return;
        caps = c;
        if (voiced2) pickVoice();
      },
      /** Đang khóa hỏi bài thì ngưng đọc */
      lock(on) {
        locked = on;
        if (on) keepRest();
        else if (hold) release();
      },
      /** captions: để phụ đề của YouTube bật hay tắt; bỏ trống thì trả về như trước khi bật */
      stop(captions) {
        if (over) return;
        cancelSpeech();
        const looking = layer ? layer.remove() : false;
        over = true;
        clearInterval(timer);
        translator.stop();
        if (ear) ear.stop();
        if (server) server.stop();
        for (const [type, fn] of Object.entries(ON)) v.removeEventListener(type, fn);
        video.giveBack();
        if ((hold || looking) && id === videoId()) v.play().catch(() => {
        });
        restoreCc(captions);
      }
    };
  }

  // src/features/youtube/dub.js
  var LABEL = "Thuyết minh và phụ đề Việt (Vocab Lock)";
  var RATES = [[0, "Tự động"], ...[0.8, 1, 1.2, 1.4, 1.6, 1.8, 2].map((x) => [x, `${String(x).replace(".", ",")}×`])];
  function createDub({ client, dictionary: dictionary2, findVoice }) {
    let S = null;
    let stored = normSettings();
    let caps = {};
    let shortsCc = false;
    const cfgNow = () => S ? S.cfg : stored;
    const openSettings = (page) => client.send({ type: "openOptions", page });
    const settingsBtn = (page) => ["Mở cài đặt AI", () => {
      openSettings(page);
      note.hide();
    }];
    const note = createNote({ clear: () => Math.max(S && S.captionTop ? Math.ceil(S.captionTop) + 12 : 0, menu.top && menu.top + 10) });
    const menu = createMenu({
      rows: [
        { id: "voice", icon: "mic", label: "Thuyết minh tiếng Việt", on: () => !!S && S.want, run: setVoice },
        // Chưa chạy gì thì phụ đề tiếng Anh trên màn hình là của chính YouTube, công tắc này đi theo nó
        { id: "en", text: "EN", label: "Phụ đề tiếng Anh", on: () => S ? S.cfg.dubCapEn && !S.captionsOff() : isShorts() ? shortsCc : cc.on, run: setEn },
        { id: "vi", text: "VI", label: "Phụ đề tiếng Việt", on: () => !!S && S.cfg.dubCapVi && !S.captionsOff(), run: setVi },
        {
          id: "rate",
          icon: "clock",
          label: "Tốc độ đọc",
          value: () => cfgNow().dubRate,
          pick: setReadRate,
          options: () => RATES,
          hint: () => "Tự động thì giọng nhanh chậm theo hình. Chọn mức chậm thì video có lúc dừng lại chờ đọc xong."
        },
        {
          id: "source",
          icon: "wave",
          label: "Nguồn lời thoại",
          value: () => sourceOf(cfgNow(), caps),
          pick: setSource,
          options: () => sourceOptions(caps),
          hint: () => sourceHint(cfgNow(), caps)
        },
        { id: "more", icon: "sliders", label: "Cài đặt thuyết minh và phụ đề", run() {
          menu.close();
          openSettings("dub");
        } }
      ],
      onSize() {
        paint();
        note.place();
      }
    });
    const button = createPlayerButton({
      label: LABEL,
      onClick(byKey) {
        if (menu.isOpen) {
          menu.close();
          return;
        }
        closeSettingsMenu();
        menu.open(player(), button.el, byKey);
        if (isShorts()) setShortsCc();
      }
    });
    function paint() {
      menu.paint();
      const state = !S ? "off" : !S.ready || S.want !== S.voiced ? "loading" : S.voiced || S.cfg.dubCapVi && !S.captionsOff() ? "on" : "off";
      button.paint(state, menu.isOpen);
    }
    const watchCc = new MutationObserver(paint);
    function attachButton() {
      if (!client.isAlive() || !videoId()) return;
      const slot = controlSlot();
      if (!slot || button.isIn(slot)) return;
      button.put(slot);
      watchCc.disconnect();
      if (cc.el) watchCc.observe(cc.el, { attributes: true, attributeFilter: ["aria-pressed"] });
      paint();
    }
    let saved = Promise.resolve();
    function save(patch) {
      stored = { ...stored, ...patch };
      if (S) S.patch(patch);
      saved = client.send({ type: "patchSettings", patch });
    }
    const clearView = () => {
      if (isShorts()) menu.close();
    };
    function setVoice(on) {
      if (on) clearView();
      if (!S) {
        if (on) start(true);
        return;
      }
      if (on) S.voiceOn();
      else if (S.cfg.dubCapVi) S.voiceOff();
      else end();
    }
    const setShortsCc = (on) => nativeCaptions(on).then((now) => {
      shortsCc = now;
      menu.paint();
      return now;
    });
    const noCaptions = () => note.say("Video này không có phụ đề của YouTube.", { ms: 4e3 });
    function setEn(on) {
      save({ dubCapEn: on });
      if (S) {
        showCaptions(on);
        return;
      }
      if (isShorts()) {
        setShortsCc(on).then((now) => {
          if (on && !now && !S) noCaptions();
        });
        return;
      }
      if (cc.on !== on) cc.click();
      if (on) setTimeout(() => {
        if (!S && !cc.on) noCaptions();
      }, 700);
    }
    function setVi(on) {
      save({ dubCapVi: on });
      if (on) clearView();
      if (!S) {
        if (on) start(false);
        return;
      }
      if (!on && !S.want) end();
      else showCaptions(on);
    }
    function setReadRate(x) {
      const same = !!S && S.cfg.dubRate === x;
      save({ dubRate: x });
      if (S && !same) S.restart();
    }
    function setSource(x) {
      const patch = sourcePatch(x, stored, caps);
      if (Object.keys(patch).every((k) => patch[k] === stored[k])) useSource(stored);
      else save(patch);
      paint();
    }
    function useSource(cfg, newEar = false) {
      if (!S || S.ready && listensTo(cfg.dubSource, S.kind) === S.listening && !(newEar && S.listening)) return;
      const { want } = S;
      stop();
      start(want);
    }
    function showCaptions(on) {
      if (on && S.captionsOff()) cc.click();
      S.showCaptions();
      paint();
    }
    async function start(want, deaf = "") {
      const v = videoEl(), id = videoId();
      if (!v || !id || S) return;
      const me = S = createSession({
        v,
        id,
        want,
        short: isShorts(),
        cfg: normSettings({ dubCapVi: !want }),
        client,
        note,
        settingsBtn,
        dictionary: dictionary2,
        findVoice,
        onPaint: paint,
        onGone: () => stop(),
        onFault: fail,
        onVoiceFault: voiceFail,
        onDeaf(why) {
          const now = S.want;
          stop();
          start(now, why);
        }
      });
      const still = () => S === me;
      paint();
      note.say("Đang lấy lời thoại tiếng Anh…");
      let d = null;
      try {
        await saved;
        d = await client.getState();
      } catch (e) {
      }
      if (!still()) return;
      if (!d) {
        fail("Extension vừa cập nhật. Tải lại trang rồi thử lại nhé.");
        return;
      }
      me.configure(d);
      if (!d.caps.llm && !d.caps.dubLlm) {
        fail("Cần cấu hình AI để dịch lời thoại.", { settings: "dub" });
        return;
      }
      const ear = d.settings.dubEar, canListen = EARS[ear].ready(d.caps), source = canListen && !deaf ? d.settings.dubSource : "youtube";
      const [canSpeak, captions] = await Promise.all([!me.want || me.canSpeak(), loadCaptions(id, skipKinds(source))]);
      if (!still()) return;
      if (me.want && !canSpeak && !me.cfg.dubCapVi) {
        me.noVoice();
        return;
      }
      const t = await readTranscript({ captions, source, ear, videoId: id, canListen, send: client.send, confirm: note.confirm, still });
      if (!still()) return;
      if (!t) stop();
      else if (t.fault) fail(t.fault, t);
      else {
        const missed = !t.listen && listensTo(d.settings.dubSource, t.kind);
        me.begin(t, captions, missed ? `${deaf || EARS[ear].missing} Đang dùng phụ đề của YouTube.` : "");
      }
    }
    function stop(captions) {
      if (!S) return;
      const me = S;
      S = null;
      me.stop(captions);
      note.hide();
      paint();
    }
    const end = () => stop(S.cfg.dubCapEn && !S.captionsOff());
    const sayFault = (text, settings, again) => note.say(text, {
      buttons: [...settings ? [settingsBtn(settings)] : [], ...again ? [["Bật lại", again]] : [], ["Đóng", note.hide]]
    });
    function fail(text, { settings = "", retry = false } = {}) {
      if (!S) return;
      const { want } = S;
      stop();
      sayFault(text, settings, retry && (() => start(want)));
    }
    function voiceFail(text, { settings = "", retry = false } = {}) {
      if (!S.cfg.dubCapVi) {
        fail(text, { settings, retry });
        return;
      }
      S.voiceOff();
      sayFault(text, settings, retry && (() => {
        note.hide();
        setVoice(true);
      }));
    }
    function onStorage(c) {
      const cfg = c.settings && normSettings(c.settings.newValue);
      if (cfg) stored = cfg;
      if (c.aiCaps) caps = c.aiCaps.newValue || {};
      if (!S) {
        menu.paint();
        return;
      }
      if (c.pendingQuiz) S.lock(!!c.pendingQuiz.newValue);
      if (c.aiCaps) S.capsChanged(caps);
      if (!cfg) return;
      if (!S.want && !cfg.dubCapVi && normSettings(c.settings.oldValue).dubCapVi) {
        S.patch(cfg);
        end();
      } else {
        S.configChanged(cfg);
        const old = normSettings(c.settings.oldValue), newEar = cfg.dubEar !== old.dubEar;
        if (newEar || cfg.dubSource !== old.dubSource) useSource(cfg, newEar);
      }
    }
    client.storage.watch(onStorage);
    client.storage.get(["settings", "aiCaps"]).then((d) => {
      stored = normSettings(d.settings);
      caps = d.aiCaps || {};
      menu.paint();
    }).catch(() => {
    });
    document.addEventListener("yt-navigate-start", () => {
      menu.close();
      if (S) stop();
      else note.hide();
    });
    document.addEventListener("yt-navigate-finish", () => {
      if (S && videoId() !== S.id) stop();
      attachButton();
    });
    window.addEventListener("pagehide", () => stop());
    attachButton();
    setInterval(() => {
      if (!document.hidden) attachButton();
    }, 1500);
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
      const settle2 = (result) => {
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
          } else if (m.kind === "done") settle2(m.result);
        });
        port.onDisconnect.addListener(dropped);
        port.postMessage(msg);
      } catch (e) {
        dropped();
      }
      p.cancel = () => settle2(null);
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

  // src/platform/web/vi-voice.js
  function viVoice(pref, wait = 3e3) {
    const pick = () => {
      const list = speechSynthesis.getVoices().filter((v) => /^vi\b/i.test(v.lang || ""));
      const want = pref === "edge-male" ? /nam\s*minh/i : /ho[aà]i\s*my/i;
      return list.find((v) => want.test(v.name)) || list[0] || null;
    };
    return new Promise((resolve) => {
      const t0 = Date.now();
      const step = () => {
        const v = pick();
        if (v || Date.now() - t0 > wait) return resolve(v);
        setTimeout(step, 150);
      };
      step();
    });
  }

  // src/entries/youtube.js
  var dictionary = {
    quick: (...args) => window.VLUI.quick(...args),
    close: () => window.VLUI.close(),
    get mode() {
      return window.VLUI.mode;
    },
    get host() {
      return window.VLUI.host;
    },
    /** Hàm dịch dòng phụ đề đang hiện, cho Alt + W khi không bôi đen gì */
    onLine(fn) {
      window.VLUI.caption = fn;
    }
  };
  if (window.top === window && !window.__vlDub) {
    window.__vlDub = true;
    createDub({ client: createChromeClient(), dictionary, findVoice: viVoice });
  }
})();
