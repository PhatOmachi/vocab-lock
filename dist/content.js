/* File sinh ra từ src/ bằng "npm run build" — đừng sửa trực tiếp */
(() => {
  // src/core/util/random.js
  var shuffle = (a) => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  // src/core/util/text.js
  var clean = (s, max = 300) => String(s == null ? "" : s).replace(/\s+/g, " ").trim().slice(0, max);
  var cleanLayout = (s, max = 1e3) => String(s == null ? "" : s).replace(/\r\n?/g, "\n").split("\n").map((l) => {
    const text = l.replace(/\s+/g, " ").trim(), pad = l.match(/^\s*/)[0].replace(/\t/g, "  ").length;
    return text && " ".repeat(Math.min(pad - pad % 2, 12)) + text;
  }).join("\n").replace(/\n{3,}/g, "\n\n").trim().slice(0, max);
  var wordKey = (en) => clean(en).toLowerCase();
  var stripAccents = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D");
  function fold(s) {
    return stripAccents(String(s || "").normalize("NFC").toLowerCase()).replace(/\s+/g, " ").trim();
  }

  // src/core/words/grading.js
  function normAnswer(s, ignoreAccents) {
    let t = String(s || "").normalize("NFC").toLowerCase();
    t = t.replace(/[.,!?;:"'“”‘’…()[\]{}<>~`]/g, " ");
    if (ignoreAccents) t = stripAccents(t);
    return t.replace(/\s+/g, " ").trim();
  }
  function meanings(vi) {
    return String(vi || "").split(/[,;\/|\n]+/).map((s) => s.trim()).filter(Boolean);
  }
  function checkMeaning(answer, vi, ignoreAccents) {
    const a = normAnswer(answer, ignoreAccents);
    if (!a) return false;
    const cands = /* @__PURE__ */ new Set();
    for (const m of [String(vi || ""), ...meanings(vi)]) {
      cands.add(normAnswer(m, ignoreAccents));
      cands.add(normAnswer(m.replace(/\([^)]*\)/g, " "), ignoreAccents));
    }
    cands.delete("");
    return cands.has(a);
  }
  function normEnglish(s) {
    return String(s || "").toLowerCase().replace(/[’`]/g, "'").replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ").trim().replace(/^to /, "");
  }
  function checkEnglish(answer, targets) {
    const a = normEnglish(answer);
    return !!a && targets.some((t) => normEnglish(t) === a);
  }
  function findInSentence(sentence, en) {
    const esc = String(en).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
    if (!esc) return null;
    const m = String(sentence || "").match(new RegExp(`\\b(${esc}[a-z]*)\\b`, "i"));
    return m ? m[1] : null;
  }
  function maskWord(s) {
    return String(s).trim().split(/\s+/).map((w) => [...w].map((c, i) => i === 0 ? c : "_").join(" ")).join("   ");
  }

  // src/core/quiz/modes.js
  function buildChoices(w, words) {
    const mine = new Set(meanings(w.vi).map(fold));
    const seen = /* @__PURE__ */ new Set();
    const others = [];
    for (const x of shuffle(words.filter((x2) => x2.id !== w.id))) {
      const m = meanings(x.vi)[0];
      const f = fold(m);
      if (!m || mine.has(f) || seen.has(f)) continue;
      seen.add(f);
      others.push(m);
      if (others.length === 3) break;
    }
    if (others.length < 3) return null;
    return shuffle([{ text: meanings(w.vi)[0] || w.vi, correct: true }, ...others.map((t) => ({ text: t, correct: false }))]);
  }
  function clozeFromSaved(w) {
    for (const s of [w.example, w.context]) {
      const ans = findInSentence(s, w.en);
      if (ans) return { sentence: clean(s), answer: ans, vi: s === w.example ? w.exampleVi || "" : "", ai: false };
    }
    return null;
  }
  var QUIZ_MODES = {
    meaning: { label: "Nghĩa của từ" },
    reverse: { label: "Đoán từ" },
    choice: {
      label: "Trắc nghiệm",
      usable: ({ w, words }) => !!buildChoices(w, words),
      prepare({ w, words }) {
        const choices = buildChoices(w, words);
        return choices && { choices };
      }
    },
    cloze: {
      label: "Điền vào chỗ trống",
      usable: ({ w, caps }) => !!(caps.llm || clozeFromSaved(w)),
      async prepare({ w, caps, learner }) {
        const cloze = caps.llm && await learner.cloze(w).catch(() => null) || clozeFromSaved(w);
        return cloze && { cloze };
      }
    },
    speak: { label: "Luyện phát âm", usable: ({ caps }) => !!(caps.deepgram && caps.mic) }
  };
  var MODE_LABELS = Object.fromEntries(Object.entries(QUIZ_MODES).map(([id, m]) => [id, m.label]));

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
  function inEditable(target) {
    const isField = (n2) => /^(INPUT|TEXTAREA|SELECT)$/.test(n2.tagName) || n2.isContentEditable;
    const ae = document.activeElement;
    if (ae && isField(ae)) return true;
    let n = target;
    if (n && n.nodeType === 3) n = n.parentElement;
    for (let i = 0; i < 5 && n; i++, n = n.parentElement) {
      if (n.nodeType === 1 && isField(n)) return true;
    }
    return false;
  }
  var afterTwoFrames = () => new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(resolve));
  });
  function whenRoot(cb) {
    if (document.documentElement) {
      cb();
      return;
    }
    const o = new MutationObserver(() => {
      if (document.documentElement) {
        o.disconnect();
        cb();
      }
    });
    o.observe(document, { childList: true });
  }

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
  var IPA_PIECE = {
    p: "pơ",
    b: "bơ",
    t: "tơ",
    d: "đơ",
    k: "cơ",
    g: "gơ",
    f: "phơ",
    v: "vơ",
    "θ": "thơ",
    "ð": "đơ",
    s: "x",
    z: "dơ",
    "ʃ": "sơ",
    "ʒ": "giơ",
    "tʃ": "chơ",
    "dʒ": "giơ",
    m: "mơ",
    n: "nơ",
    "ŋ": "ngơ",
    l: "lơ"
  };
  var IPA_TOKENS = [...Object.keys(IPA_V), ...Object.keys(IPA_C)].sort((a, b) => b.length - a.length);
  var IPA_L = { i: "iu", "ê": "êu", e: "eo", a: "ao", "â": "âu", "ơ": "ồ", u: "u" };
  var viTone = (v, mark) => (v[0].normalize("NFD") + mark).normalize("NFC") + v.slice(1);
  function ipaSyllable({ onset, nuc, coda, primary }) {
    const pre = [], post = [];
    const on = onset.slice();
    let glideU = false;
    if (on.length >= 2 && on[on.length - 1] === "j" && /^u/.test(IPA_V[nuc] || "")) {
      on.pop();
      glideU = true;
    }
    const last2 = on.slice(-2).join(" ");
    if (last2 === "t r") on.splice(-2, 2, "tr");
    else if (last2 === "k w" || last2 === "g w") on.splice(-2, 2, last2[0] + "w");
    while (on.length > 1) {
      const c2 = on.shift();
      pre.push(c2 === "s" ? "x" : (IPA_C[c2] || "") + "ơ");
    }
    const c = on[0];
    let v = (glideU ? "i" : "") + (IPA_V[nuc] || "");
    let fin = "", stop = false;
    let rest = coda.filter((x) => !["r", "h", "j", "w"].includes(x));
    if (rest.length) {
      const c0 = rest[0];
      const front = /[iê]$/.test(v);
      const FIN = {
        p: "p",
        b: "p",
        t: "t",
        d: "t",
        k: front ? "ch" : "c",
        g: front ? "ch" : "c",
        m: "m",
        n: "n",
        "ŋ": /[iêe]$/.test(v) ? "nh" : "ng"
      };
      if (FIN[c0]) {
        fin = FIN[c0];
        stop = /^[ptc]/.test(fin);
        rest = rest.slice(1);
      } else if (c0 === "l") {
        rest = rest.slice(1);
        if (IPA_L[v]) v = IPA_L[v];
        else post.push("ồ");
      }
      for (const x of rest) if (IPA_PIECE[x]) post.push(IPA_PIECE[x]);
    }
    if (stop) v = viTone(v, primary ? "́" : "̣");
    let head2 = "";
    if (c === "tr") head2 = "tr";
    else if (c === "kw" || c === "gw") {
      head2 = c === "kw" ? "qu" : "gu";
      v = v.replace(/^i/, "y").replace(/^í/, "ý").replace(/^ị/, "ỵ");
    } else if (c === "w") {
      if (/^[ao]/.test(IPA_V[nuc] || "")) {
        head2 = "o";
        if (v[0] !== "a" && !/^[áạ]/.test(v)) v = (stop ? viTone("a", primary ? "́" : "̣") : "a") + v.slice(1);
      } else if (/^[eéẹ]/.test(v)) head2 = "o";
      else if (/^[iíị]/.test(v)) {
        head2 = "u";
        v = v.replace(/^i/, "y").replace(/^í/, "ý").replace(/^ị/, "ỵ");
      } else head2 = "u";
    } else if (c === "j") head2 = /^u/.test(IPA_V[nuc] || "") ? "di" : "d";
    else if (c) {
      const front = /^[iíịeéẹêếệy]/.test(v);
      head2 = c === "k" ? front ? "k" : "c" : c === "g" ? front ? "gh" : "g" : c === "ŋ" ? front ? "ngh" : "ng" : (c === "dʒ" || c === "ʒ") && /^[iíị]/.test(v) ? "g" : IPA_C[c] || "";
    }
    let main = head2 + v + fin;
    if (primary) main = main.toUpperCase();
    return [...pre, main, ...post].join("-");
  }
  function ipaWord(w) {
    const toks = [];
    for (let i = 0; i < w.length; ) {
      const ch = w[i];
      if (ch === "ˈ" || ch === "'") {
        toks.push({ k: "S1" });
        i++;
        continue;
      }
      if (ch === "ˌ") {
        toks.push({ k: "S2" });
        i++;
        continue;
      }
      if (ch === ".") {
        toks.push({ k: "B" });
        i++;
        continue;
      }
      const t = IPA_TOKENS.find((x) => w.startsWith(x, i));
      if (!t) {
        i++;
        continue;
      }
      toks.push({ k: IPA_V[t] !== void 0 ? "V" : "C", v: t });
      i += t.length;
    }
    const vi = toks.map((t, i) => t.k === "V" ? i : -1).filter((i) => i >= 0);
    if (!vi.length) return "";
    const hasStress = toks.some((t) => t.k === "S1");
    const syl = vi.map((i) => ({ onset: [], nuc: toks[i].v, coda: [], primary: false }));
    const cons = (arr) => arr.filter((t) => t.k === "C").map((t) => t.v);
    const first = toks.slice(0, vi[0]);
    syl[0].onset = cons(first);
    syl[0].primary = first.some((t) => t.k === "S1");
    for (let n = 1; n < vi.length; n++) {
      const seg = toks.slice(vi[n - 1] + 1, vi[n]);
      const m = seg.map((t) => t.k).lastIndexOf("S1") >= 0 ? seg.map((t) => t.k).lastIndexOf("S1") : Math.max(seg.map((t) => t.k).lastIndexOf("S2"), seg.map((t) => t.k).lastIndexOf("B"));
      let coda, onset;
      if (m >= 0) {
        coda = cons(seg.slice(0, m));
        onset = cons(seg.slice(m + 1));
        syl[n].primary = seg[m].k === "S1";
      } else {
        const c = cons(seg);
        const k = c.length >= 2 && /^[kg] w$|^t r$/.test(c.slice(-2).join(" ")) ? 2 : 1;
        onset = c.slice(-k);
        coda = c.slice(0, -k);
      }
      syl[n - 1].coda = coda;
      syl[n].onset = onset;
    }
    syl[syl.length - 1].coda = cons(toks.slice(vi[vi.length - 1] + 1));
    if (!hasStress && syl.length === 1) syl[0].primary = true;
    return syl.map(ipaSyllable).join("-");
  }
  function ipaToVi(ipa) {
    const s = String(ipa || "").split(/[,;]/)[0].replace(/[/[\]]/g, "").replace(/\([^)]*\)/g, "").replace(/ɚ/g, "ər").replace(/ɝ/g, "ɜːr").replace(/ɹ/g, "r").replace(/ɾ/g, "t").replace(/ɡ/g, "g").replace(/ɫ/g, "l").replace(/[ɐɵ]/g, "ə").replace(/ᵻ/g, "ɪ").replace(/ʉ/g, "u").replace(/ʍ/g, "w").replace(/ʧ/g, "tʃ").replace(/ʤ/g, "dʒ").replace(/:/g, "ː").replace(/([nlm])̩/g, "ə$1").replace(/[̀-ͯ]/g, "").replace(/[ʔ‿ˑ]/g, "");
    return s.trim().split(/\s+/).map(ipaWord).filter(Boolean).join(" ").slice(0, 80);
  }

  // src/ui/widgets.js
  var spinner = () => h("span", { class: "spin", "aria-hidden": "true" });
  var lozenge = (text, kind = "") => h("span", { class: `lz ${kind}` }, text);
  function btn(label, { kind = "", icon: name, onclick, type = "button", title } = {}) {
    return h("button", { class: `btn ${kind}`, type, title, onclick }, name ? icon(name) : null, label ? h("span", {}, label) : null);
  }
  var iconBtn = (name, title, onclick, size = 16) => h("button", { class: "ibtn", type: "button", title, "aria-label": title.replace(/ \(.*\)$/, ""), onclick }, icon(name, size));
  var closeBtn = (onclick) => iconBtn("close", "Đóng (Esc)", onclick);
  var MSG_ICONS = { error: "error", success: "success", info: "info", ai: "sparkles" };
  function setMsg(el, kind, text, { loading = false } = {}) {
    el.className = `imsg ${kind || ""}`;
    el.textContent = "";
    if (!text) return;
    el.append(loading ? spinner() : icon(MSG_ICONS[kind] || "info", 16), h("span", {}, text));
  }
  function message(kind, text, opts) {
    const el = h("div", { class: "imsg", "aria-live": "polite" });
    setMsg(el, kind, text, opts);
    return el;
  }
  var SECTION_ICONS = { discovery: "sparkles", success: "success" };
  function sectionMsg(kind, title, desc) {
    return h(
      "div",
      { class: `smsg ${kind}` },
      icon(SECTION_ICONS[kind] || "info", 20),
      h("div", {}, h("div", { class: "smsg-title" }, title), desc ? h("div", { class: "smsg-desc" }, desc) : null)
    );
  }
  function field(label, input, { optional, helper } = {}) {
    return h(
      "div",
      {},
      h("label", { class: "flabel" }, label, optional ? h("span", { class: "optional" }, " (không bắt buộc)") : null),
      h("div", { class: "tf" }, input),
      helper ? h("div", { class: "helper" }, helper) : null
    );
  }
  var exampleBlock = (en, vi) => en ? h("div", { class: "example" }, en, vi ? h("span", { class: "vi" }, vi) : null) : null;
  var wordRow = (w, onSave) => h(
    "div",
    { class: "tword" },
    h("span", { class: "en" }, w.en),
    h("span", { class: "vi" }, w.vi ? `– ${w.vi}` : ""),
    btn("+ Lưu", { onclick: onSave })
  );
  function autoGrow(textarea, max, extra = 0) {
    const grow2 = () => {
      textarea.style.height = "auto";
      textarea.style.height = Math.min(textarea.scrollHeight + extra, max) + "px";
    };
    textarea.addEventListener("input", grow2);
    return grow2;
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
  function actionBtn(label, run, { kind = "subtle", back = 1600 } = {}) {
    const b = btn(label, { kind });
    b.addEventListener("click", async () => {
      if (b.disabled) return;
      b.disabled = true;
      const result = await Promise.resolve().then(run).catch(() => "");
      b.disabled = false;
      if (!result) return;
      const span = b.querySelector("span");
      span.textContent = result;
      setTimeout(() => {
        if (span.isConnected) span.textContent = label;
      }, back);
    });
    return b;
  }
  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
    }
    try {
      const ta = h("textarea", { value: text });
      ta.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch (e) {
      return false;
    }
  }
  var copyBtn = (getText) => actionBtn(
    "Sao chép",
    async () => await copyText(getText() || "") ? "Đã sao chép" : "Không sao chép được",
    { back: 1400 }
  );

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
  function speakerBtn(speak, getText, label = "Nghe phát âm") {
    const b = h("button", {
      class: "spk",
      type: "button",
      title: `${label} (nhấn lần nữa để nghe chậm)`,
      "aria-label": label,
      onclick: () => speak(getText(), b)
    }, icon("speaker", 15));
    return b;
  }
  function pronRow({ send, speak }, getText, { readingText = "" } = {}) {
    const ipa = h("span", { class: "ipa", "data-empty": "" });
    const reading = h("span", { class: "reading" });
    const button = speakerBtn(speak, getText);
    const row = h("div", { class: "pron" }, button, ipa, reading);
    let seq = 0;
    let state = { ipa: "", reading: readingText, fallbackIpa: "" };
    const paint2 = () => {
      const shown = state.ipa || state.fallbackIpa;
      if (shown || !ipa.getAttribute("data-empty")) ipa.textContent = shown;
      reading.textContent = state.reading ? `${shown ? "· " : ""}đọc: ${state.reading}` : "";
    };
    const setAi = ({ ipa: aiIpa, reading: r }) => {
      state.fallbackIpa = aiIpa || "";
      state.reading = r || state.reading || (!state.ipa && aiIpa ? ipaToVi(aiIpa) : "");
      paint2();
    };
    const refresh = async () => {
      const text = clean(getText(), 120);
      const my = ++seq;
      state = { ipa: "", reading: readingText, fallbackIpa: "" };
      ipa.textContent = "";
      ipa.setAttribute("data-empty", text ? "đang tra phiên âm…" : "");
      button.disabled = !text;
      if (!text) {
        paint2();
        return;
      }
      const r = await send({ type: "getPron", en: text });
      if (my !== seq) return;
      ipa.setAttribute("data-empty", "");
      state.ipa = r && r.ipa || "";
      state.reading = r && r.reading || state.reading || r && r.readingAuto || "";
      paint2();
    };
    refresh();
    return { row, refresh, setAi, play: () => speak(getText(), button) };
  }
  function createRecorder(send, { lang, maxMs, onState, onResult }) {
    let state = "idle", timer = null;
    const set = (s) => {
      state = s;
      onState(s);
    };
    async function start2() {
      set("starting");
      const r = await send({ type: "recStart", maxMs: maxMs + 1500 });
      if (state !== "starting") return;
      if (!r || !r.ok) {
        set("idle");
        onResult({ ok: false, error: r && r.error || "unknown" });
        return;
      }
      set("recording");
      timer = setTimeout(stop, maxMs);
    }
    async function stop() {
      clearTimeout(timer);
      if (state !== "recording") return;
      set("processing");
      const r = await send({ type: "recStop", lang });
      if (state !== "processing") return;
      set("idle");
      onResult(r || { ok: false, error: "unknown" });
    }
    return {
      toggle: () => state === "idle" ? start2() : state === "recording" ? stop() : null,
      cancel() {
        clearTimeout(timer);
        if (state === "recording" || state === "starting") send({ type: "recCancel" });
        state = "cancelled";
      }
    };
  }
  var REC_ERRORS = {
    "no-key": "Chưa cấu hình Deepgram trong Cài đặt.",
    "mic-denied": "Chưa cấp quyền micro — vào Cài đặt › AI & giọng nói để cấp quyền.",
    "mic-error": "Không mở được micro.",
    empty: "Không thu được âm thanh, thử lại nhé.",
    auth: "Key Deepgram không hợp lệ.",
    network: "Không kết nối được Deepgram."
  };
  var recError = (code) => REC_ERRORS[code] || "Nhận diện giọng nói bị lỗi, thử lại nhé.";
  var micFace = (state, size) => state === "processing" || state === "starting" ? spinner() : icon(state === "recording" ? "stop" : "mic", size);

  // src/features/lock/answers.js
  function micButton({ send }, { lang, input, msg, onDone }) {
    const title = lang === "vi" ? "Nói nghĩa tiếng Việt" : "Nói từ tiếng Anh";
    const el = h("button", { class: "ibtn", type: "button", title, "aria-label": "Trả lời bằng giọng nói" }, icon("mic", 16));
    const recorder = createRecorder(send, {
      lang,
      maxMs: 5e3,
      onState(s) {
        el.className = "ibtn" + (s === "recording" ? " rec" : "");
        el.disabled = s === "processing" || s === "starting";
        el.replaceChildren(micFace(s, 16));
        if (s === "recording") setMsg(msg, "info", "Đang nghe… nói xong bấm nút đỏ (tự dừng sau 5 giây).");
        if (s === "processing") setMsg(msg, "info", "Đang nhận diện giọng nói…", { loading: true });
      },
      onResult(r) {
        if (!r.ok) return setMsg(msg, "error", recError(r.error));
        const text = (r.transcript || "").trim();
        if (!text) return setMsg(msg, "error", "Không nghe rõ, thử lại nhé.");
        input.value = text.replace(/[.!?]+$/, "");
        setMsg(msg, "", "");
        onDone();
      }
    });
    el.addEventListener("click", recorder.toggle);
    return { el, cancel: recorder.cancel };
  }
  function textAnswer(ctx, question, q, { msg, hint, on }) {
    const { send, session } = ctx;
    const input = h("input", { type: "text", placeholder: question.placeholder, autocomplete: "off", spellcheck: "false", "aria-label": question.label });
    const box2 = h("div", { class: "tf" }, input);
    const submitBtn = btn("Trả lời", { kind: "primary", type: "submit" });
    let busy = false, mic = null;
    const setBusy = (b) => {
      busy = submitBtn.disabled = input.readOnly = b;
    };
    input.addEventListener("input", () => box2.classList.remove("invalid"));
    async function askAi(text) {
      setBusy(true);
      setMsg(msg, "ai", `${session.aiName} đang xem câu trả lời của bạn…`, { loading: true });
      const r = await send({ type: "aiGrade", wordId: q.word.id, answer: text });
      if (!input.isConnected) return;
      setBusy(false);
      if (r && r.ok && r.correct) on.correct({ ai: true, reason: r.reason, answer: clean(text, 80) });
      else on.wrong(r && r.ok ? r.reason : `(Không chấm được bằng AI: ${r && r.error || "lỗi"})`);
    }
    function submit() {
      if (busy) return;
      const text = input.value;
      if (!text.trim()) return input.focus({ preventScroll: true });
      if (text.trim() === ".") return on.reveal();
      if (question.isRight(text, q, session.settings)) return on.correct();
      if (question.aiGrade && session.caps.llm && session.settings.aiGrade) return askAi(text);
      on.wrong();
    }
    if (session.settings.voiceAnswer && session.caps.deepgram) {
      mic = micButton(ctx, { lang: question.lang, input, msg, onDone: submit });
      box2.append(mic.el);
    }
    return {
      body: [h("div", { class: "field" }, h("label", { class: "flabel" }, question.label), box2, msg, hint)],
      foot: [submitBtn],
      focus: () => input,
      submit,
      hintFor(n) {
        const targets = question.targets(q), many = targets.length > 1;
        if (n >= 3) {
          return [
            many ? "Các đáp án: " : "Đáp án là ",
            ...targets.flatMap((t, i) => [i ? ", " : "", h("b", {}, t)]),
            many ? " — gõ lại 1 trong số đó để mở khóa nhé." : " — gõ lại để mở khóa nhé."
          ];
        }
        const masked = n < 1 ? [] : [many ? `Gợi ý (gõ 1 trong ${targets.length} nghĩa): ` : "Gợi ý: ", ...targets.flatMap((t) => [h("code", {}, maskWord(t)), " "])];
        return [...masked, h("div", { class: "forgot-tip" }, "Quên rồi? Gõ ", h("code", {}, "."), " rồi Enter để xem đáp án.")];
      },
      onWrong() {
        box2.classList.add("invalid");
        input.select();
      },
      onReveal() {
        box2.classList.remove("invalid");
        input.value = "";
      },
      cancel() {
        if (mic) mic.cancel();
      }
    };
  }
  function choiceAnswer(ctx, question, q, { msg, on }) {
    const options = q.data.choices.map((c, i) => {
      const b = h("button", {
        type: "button",
        class: "opt",
        onclick() {
          if (b.disabled) return;
          if (c.correct) {
            b.classList.add("right");
            on.correct();
            return;
          }
          b.classList.add("wrong");
          b.disabled = true;
          on.wrong("Chưa đúng, chọn lại nhé.");
        }
      }, h("span", { class: "key" }, "ABCD"[i]), h("span", {}, c.text));
      return b;
    });
    return {
      body: [h("div", { class: "choices", role: "group", "aria-label": "Các đáp án" }, options), msg],
      foot: [h("span", { class: "kbd-tip" }, "Phím tắt: A · B · C · D")],
      focus: () => options.find((o) => !o.disabled),
      /** Phím A–D hoặc 1–4 chọn đáp án */
      onKey(e) {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        const letter = "abcd".indexOf(e.key.toLowerCase());
        const o = options[letter >= 0 ? letter : "1234".indexOf(e.key)];
        if (o) {
          e.preventDefault();
          o.click();
        }
      }
    };
  }
  var SPEAK_LABELS = {
    starting: "Đang mở micro…",
    recording: "Đang nghe… bấm lại để dừng (tự dừng sau 3 giây)",
    processing: "Đang nhận diện…",
    idle: "Bấm micro rồi đọc to từ ở trên"
  };
  function matchSpeech(r, en) {
    const target = normEnglish(en), heard = normEnglish(r.transcript);
    if (!heard || !` ${heard} `.includes(` ${target} `)) return null;
    const parts = target.split(" ");
    const confs = (r.words || []).filter((x) => parts.includes(normEnglish(x.word))).map((x) => x.confidence || 0);
    return { heard: r.transcript.trim(), conf: confs.length ? Math.round(confs.reduce((a, b) => a + b, 0) / confs.length * 100) : 0 };
  }
  function speakAnswer({ send }, question, q, { msg, hint, on }) {
    const mic = h("button", { type: "button", class: "mic-big", "aria-label": "Bấm để nói" }, icon("mic", 26));
    const label = h("div", { class: "mic-label" }, SPEAK_LABELS.idle);
    const recorder = createRecorder(send, {
      lang: "en",
      maxMs: 3500,
      onState(s) {
        mic.className = "mic-big" + (s === "recording" ? " rec" : s === "processing" || s === "starting" ? " busy" : "");
        mic.replaceChildren(micFace(s, 26));
        label.textContent = SPEAK_LABELS[s] || "";
      },
      onResult(r) {
        if (!mic.isConnected) return;
        if (!r.ok) return setMsg(msg, "error", recError(r.error));
        const speak = matchSpeech(r, q.word.en);
        if (speak) return on.correct({ speak });
        const heard = (r.transcript || "").trim();
        on.wrong(heard ? `Nghe được “${heard}” — chưa khớp, đọc lại nhé.` : "Không nghe rõ, đọc lại to hơn nhé.");
      }
    });
    mic.addEventListener("click", recorder.toggle);
    return {
      body: [h("div", { class: "speak" }, mic, label), msg, hint],
      foot: [btn("Gõ nghĩa thay vì nói", { kind: "subtle", onclick: on.switchToMeaning })],
      focus: () => mic,
      hintFor: (n) => n >= 2 ? ["Mẹo: bấm nút loa để nghe mẫu, nhấn 2 lần để nghe chậm."] : [],
      cancel: recorder.cancel
    };
  }
  var ANSWERS = { text: textAnswer, choice: choiceAnswer, speak: speakAnswer };

  // src/features/lock/freeze.js
  var KEEP_MS = 700;
  function createFreeze({ host, shouldPause }) {
    const pausedByUs = /* @__PURE__ */ new Set();
    let timer = null, overflow = null;
    function pauseMedia(initial) {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {
      });
      if (!shouldPause()) return;
      for (const m of document.querySelectorAll("video, audio")) {
        try {
          if (m.paused) continue;
          if (initial) pausedByUs.add(m);
          m.pause();
        } catch (e) {
        }
      }
    }
    function resumeMedia() {
      const list2 = [...pausedByUs];
      pausedByUs.clear();
      if (!list2.length) return;
      setTimeout(() => {
        for (const m of list2) {
          if (!m.isConnected || !m.paused || m.ended) continue;
          try {
            const p = m.play();
            if (p && p.catch) p.catch(() => {
            });
          } catch (e) {
          }
        }
      }, 250);
    }
    return {
      start() {
        const de = document.documentElement;
        if (de && overflow === null) {
          overflow = [de.style.getPropertyValue("overflow"), de.style.getPropertyPriority("overflow")];
          de.style.setProperty("overflow", "hidden", "important");
        }
        pauseMedia(true);
        const a = document.activeElement;
        if (a && a !== host.el && a !== document.body && a.blur) a.blur();
        clearInterval(timer);
        timer = setInterval(() => {
          pauseMedia(false);
          host.mount();
        }, KEEP_MS);
      },
      /** resume = false: sắp hiện câu hỏi khác nên chưa phát lại */
      stop({ resume = true } = {}) {
        clearInterval(timer);
        timer = null;
        const de = document.documentElement;
        if (de && overflow !== null) {
          if (overflow[0]) de.style.setProperty("overflow", overflow[0], overflow[1]);
          else de.style.removeProperty("overflow");
        }
        overflow = null;
        if (resume) resumeMedia();
      }
    };
  }

  // src/features/lock/questions.js
  var prompt = (text) => h("div", { class: "prompt" }, text);
  var wordCard = (...kids) => h("div", { class: "wordcard" }, ...kids);
  var posLine = (w) => w.pos ? h("div", { class: "meta" }, lozenge(w.pos)) : null;
  function splitCloze({ sentence, answer }) {
    const i = sentence.toLowerCase().indexOf(answer.toLowerCase());
    return i < 0 ? [sentence, ""] : [sentence.slice(0, i), sentence.slice(i + answer.length)];
  }
  var typeEnglish = { answer: "text", placeholder: "Gõ từ tiếng Anh…", lang: "en" };
  var QUESTIONS = {
    meaning: {
      answer: "text",
      sound: true,
      aiGrade: true,
      label: "Nghĩa tiếng Việt",
      placeholder: "Gõ nghĩa tiếng Việt…",
      lang: "vi",
      // Không hiện ghi chú lúc đang hỏi: thường chứa câu ví dụ kèm nghĩa → lộ đáp án
      card: ({ word, pron }) => wordCard(prompt("Nghĩa tiếng Việt của từ này là gì?"), h("div", { class: "word" }, word.en), pron.row, posLine(word)),
      // Gợi ý TẤT CẢ các nghĩa đã lưu (gõ đúng 1 trong số đó là được), không chỉ nghĩa đầu
      targets: ({ word }) => meanings(word.vi).length ? meanings(word.vi) : [word.vi],
      isRight: (text, { word }, settings) => checkMeaning(text, word.vi, settings.ignoreAccents)
    },
    reverse: {
      ...typeEnglish,
      label: "Từ tiếng Anh",
      card: ({ word }) => wordCard(prompt("Từ tiếng Anh nào có nghĩa là"), h("div", { class: "word vi" }, word.vi), posLine(word)),
      targets: ({ word }) => [word.en],
      isRight: (text, { word }) => checkEnglish(text, [word.en])
    },
    cloze: {
      ...typeEnglish,
      label: "Từ còn thiếu",
      usable: ({ data }) => !!(data.cloze && data.cloze.sentence),
      badge: ({ data }) => data.cloze.ai ? "AI" : "",
      card(q) {
        const [before, after] = splitCloze(q.data.cloze);
        q.trans = h("div", { class: "trans" });
        return wordCard(
          prompt("Điền từ còn thiếu vào chỗ trống"),
          h("div", { class: "sentence" }, before, h("span", { class: "blank", "aria-label": "chỗ trống" }), after),
          h("div", { class: "meta" }, "Nghĩa của từ cần điền:", h("b", {}, meanings(q.word.vi).join(", ") || q.word.vi)),
          q.trans
        );
      },
      onAttempt(n, { trans, data }) {
        if (n >= 1 && data.cloze.vi) trans.textContent = `“${data.cloze.vi}”`;
      },
      targets: ({ data }) => [data.cloze.answer],
      isRight: (text, { word, data }) => checkEnglish(text, [data.cloze.answer, word.en])
    },
    choice: {
      answer: "choice",
      sound: true,
      usable: ({ data }) => Array.isArray(data.choices),
      card: ({ word, pron }) => wordCard(prompt("Chọn nghĩa đúng của từ"), h("div", { class: "word" }, word.en), pron.row, posLine(word))
    },
    speak: {
      answer: "speak",
      sound: true,
      card: ({ word, pron }) => wordCard(
        prompt("Đọc to từ này"),
        h("div", { class: "word" }, word.en),
        pron.row,
        h("div", { class: "meta" }, meanings(word.vi).join(", "))
      )
    }
  };
  function questionOf(mode, q) {
    const id = QUESTIONS[mode] && (!QUESTIONS[mode].usable || QUESTIONS[mode].usable(q)) ? mode : "meaning";
    return { id, ...QUESTIONS[id] };
  }

  // src/ui/explain.js
  var head = () => h("div", { class: "xhead" }, icon("sparkles", 16), "Giải thích thêm");
  var section = (label, ...kids) => h("div", { class: "xsect" }, h("div", { class: "xlbl" }, label), ...kids);
  function details(r) {
    const out = [];
    const list2 = (label, items) => {
      if (Array.isArray(items) && items.length) out.push(section(label, h("ul", {}, items.map((x) => h("li", {}, String(x))))));
    };
    if (r.nuance) out.push(h("div", { class: "xsect" }, r.nuance));
    list2("Cụm từ hay đi kèm", r.collocations);
    list2("Từ gần nghĩa", r.synonyms);
    if (r.mistakes) out.push(section("Lỗi thường gặp", h("div", {}, r.mistakes)));
    const examples = (Array.isArray(r.examples) ? r.examples : []).filter((ex) => ex && (ex.en || ex.vi));
    if (examples.length) out.push(section("Ví dụ", examples.map((ex) => h("div", { class: "xex" }, ex.en || "", ex.vi ? h("span", { class: "vi" }, ex.vi) : null))));
    return out.length ? out : [h("div", { class: "xsect" }, "Không có thêm gì để giải thích.")];
  }
  function explainBtn({ send, session }, container, question, { onStart = () => {
  }, onResize = () => {
  }, isStale = () => false } = {}) {
    const b = btn("Giải thích thêm", { kind: "discovery", icon: "sparkles" });
    let panel = null;
    b.addEventListener("click", async () => {
      if (isStale()) return;
      onStart();
      b.disabled = true;
      if (panel) panel.remove();
      const mine = panel = h("div", { class: "xpanel" }, head(), message("ai", `${session.aiName} đang giải thích…`, { loading: true }));
      container.append(mine);
      onResize();
      const r = await send({ type: "aiExplain", ...question() });
      if (!mine.isConnected || isStale()) return;
      mine.replaceChildren(head(), ...r && r.ok ? details(r) : [message("error", r && r.error || `Không giải thích được bằng ${session.aiName}.`)]);
      b.disabled = false;
      onResize();
    });
    return b;
  }

  // src/features/lock/success.js
  var AUTO_CLOSE_S = 10;
  function headline(word, { ai, reason, speak, autoLearned }, aiName) {
    if (ai) return sectionMsg("discovery", `${aiName} chấp nhận câu trả lời`, reason || null);
    if (speak) return sectionMsg("success", "Phát âm chuẩn rồi!", `Deepgram nghe được “${speak.heard}”${speak.conf ? ` · độ rõ ${speak.conf}%` : ""}.`);
    return sectionMsg("success", "Chính xác!", autoLearned ? `Đúng ${word.streak} lần liên tiếp — đã tự đánh dấu là thuộc 🎉` : null);
  }
  function wordCard2(ctx, w) {
    const stat = (label, n) => h("span", {}, `${label} `, h("b", {}, String(n || 0)));
    return h(
      "div",
      { class: "wordcard" },
      h("div", { class: "word small" }, w.en),
      pronRow(ctx, () => w.en).row,
      w.pos || w.note ? h("div", { class: "meta" }, w.pos ? lozenge(w.pos) : null, w.note ? h("span", { class: "note-text" }, w.note) : null) : null,
      h("div", { class: "meaning" }, w.vi),
      exampleBlock(w.example, w.exampleVi),
      h("div", { class: "stats" }, stat("Đúng", w.correct), stat("Sai", w.wrong), stat("Liên tiếp", w.streak))
    );
  }
  function addMeaning({ send }, w, answer) {
    const msg = h("div", { class: "imsg" });
    const add = btn(`Thêm “${answer}” vào nghĩa`, { kind: "discovery", icon: "plus" });
    add.addEventListener("click", async () => {
      add.disabled = true;
      const r = await send({ type: "addMeaning", wordId: w.id, meaning: answer });
      if (r && r.ok) {
        add.remove();
        setMsg(msg, "success", "Đã thêm vào danh sách nghĩa.");
      } else {
        add.disabled = false;
        setMsg(msg, "error", "Không thêm được.");
      }
    });
    return h("div", {}, add, msg);
  }
  function showSuccess(ctx, { body, foot, word, result, isHovered, onDone }) {
    const go = btn("Tiếp tục", { kind: "primary", onclick: () => onDone(false) });
    const label = go.querySelector("span");
    body.replaceChildren(headline(word, result, ctx.session.aiName), wordCard2(ctx, word));
    if (result.ai && result.answer) body.append(addMeaning(ctx, word, result.answer));
    let left = AUTO_CLOSE_S;
    const paint2 = () => {
      label.textContent = `Tiếp tục (${left})`;
    };
    const timer = setInterval(() => {
      if (isHovered()) return;
      left--;
      if (left <= 0) onDone(false);
      else paint2();
    }, 1e3);
    const stop = () => {
      clearInterval(timer);
      label.textContent = "Tiếp tục";
    };
    paint2();
    const explain2 = ctx.session.caps.llm ? explainBtn(ctx, body, () => ({ en: word.en, vi: word.vi, context: word.context || word.example }), { onStart: stop }) : null;
    const learned = result.autoLearned ? null : btn("Đã thuộc, không hỏi lại", { kind: "subtle", onclick: () => onDone(true) });
    foot.replaceChildren(...[h("span", { class: "left" }), explain2, learned, go].filter(Boolean));
    return { focus: () => go, stop };
  }

  // src/features/lock/lock-screen.js
  function createLockScreen(ctx) {
    const { send, session, host, stage } = ctx;
    const freeze = createFreeze({ host, shouldPause: () => session.settings.pauseMedia !== false });
    let lock = null;
    function focus() {
      if (!lock) return;
      const t = lock.view.focus();
      if (t && host.root.activeElement !== t) t.focus({ preventScroll: true });
    }
    function paintAttempts() {
      const { q, question, view, left, hint } = lock, n = lock.attempts;
      left.textContent = n ? `Đã sai ${n} lần` : "";
      if (question.onAttempt) question.onAttempt(n, q);
      hint.replaceChildren(...view.hintFor ? view.hintFor(n) : []);
    }
    function shake() {
      const m = lock.modal;
      m.classList.remove("shake");
      void m.offsetWidth;
      m.classList.add("shake");
    }
    const asking = (mine) => lock === mine && !mine.done && !mine.busy;
    const callbacks = (mine) => ({
      async correct(result = {}) {
        if (!asking(mine)) return;
        mine.busy = true;
        if (mine.view.cancel) mine.view.cancel();
        const r = await send({ type: "quizCorrect", wordId: mine.wordId });
        if (lock !== mine) return;
        mine.done = true;
        mine.view = showSuccess(ctx, {
          body: mine.body,
          foot: mine.foot,
          word: r && r.word || mine.q.word,
          result: { ...result, autoLearned: !!(r && r.autoLearned) },
          isHovered: () => mine.hover,
          onDone: finish
        });
        setTimeout(focus, 30);
      },
      wrong(text) {
        if (!asking(mine)) return;
        mine.attempts++;
        setMsg(mine.msg, "error", mine.question.answer === "text" ? `Chưa đúng rồi. ${text || "Thử lại nhé!"}` : text);
        if (mine.view.onWrong) mine.view.onWrong();
        shake();
        paintAttempts();
        send({ type: "quizWrong", wordId: mine.wordId });
        setTimeout(focus, 0);
      },
      /** Quên từ: tính như sai đủ 3 lần để hiện luôn đáp án (vẫn phải gõ lại mới mở khóa) */
      reveal() {
        if (!asking(mine)) return;
        mine.attempts = Math.max(mine.attempts + 1, 3);
        setMsg(mine.msg, "info", "Đáp án ở bên dưới — gõ lại để mở khóa nhé.");
        mine.view.onReveal();
        paintAttempts();
        focus();
        send({ type: "quizWrong", wordId: mine.wordId, reveal: true });
      },
      switchToMeaning() {
        if (!asking(mine)) return;
        if (mine.view.cancel) mine.view.cancel();
        send({ type: "quizSwitch", wordId: mine.wordId });
      }
    });
    async function finish(markLearned) {
      if (!lock) return;
      const { wordId } = lock;
      hide();
      await send({ type: "quizFinish", wordId, markLearned });
    }
    function hide({ resume = true } = {}) {
      if (!lock) return;
      const { view, overlay } = lock;
      lock = null;
      stage.locked = false;
      if (view.cancel) view.cancel();
      if (view.stop) view.stop();
      overlay.remove();
      freeze.stop({ resume });
    }
    function show(pending, word) {
      const q = { word, data: pending };
      const question = questionOf(pending.mode, q);
      const sig = `${pending.wordId}|${question.id}|${pending.startedAt}`;
      if (lock && lock.sig === sig) {
        lock.attempts = Math.max(lock.attempts, pending.attempts || 0);
        if (!lock.done) paintAttempts();
        return;
      }
      hide({ resume: false });
      stage.clear();
      stage.locked = true;
      if (question.sound) q.pron = pronRow(ctx, () => word.en);
      const badge = question.badge && question.badge(q);
      const msg = h("div", { class: "imsg", "aria-live": "polite" }), hint = h("div", { class: "hint" }), left = h("span", { class: "left" });
      const body = h("div", { class: "mbody" }), foot = h("footer", { class: "mfoot" });
      const modal = h(
        "form",
        {
          class: "modal",
          role: "dialog",
          "aria-modal": "true",
          "aria-label": "Vocab Lock – ôn từ vựng",
          novalidate: true,
          onsubmit: (e) => {
            e.preventDefault();
            if (lock && !lock.done && lock.view.submit) lock.view.submit();
          },
          onmouseenter: () => {
            if (lock) lock.hover = true;
          },
          onmouseleave: () => {
            if (lock) lock.hover = false;
          }
        },
        h(
          "header",
          { class: "mhead" },
          h("h1", { class: "mtitle" }, "Ôn từ vựng"),
          lozenge(MODE_LABELS[question.id], "info"),
          badge ? lozenge(badge, "discovery") : null,
          h("span", { class: "lockinfo", title: "Trả lời đúng để mở khóa trình duyệt" }, icon("lock", 12), "Đang khóa")
        ),
        body,
        foot
      );
      const mine = lock = {
        sig,
        wordId: word.id,
        q,
        question,
        attempts: pending.attempts || 0,
        done: false,
        busy: false,
        hover: false,
        msg,
        hint,
        left,
        body,
        foot,
        modal,
        overlay: h("div", { class: "blanket" }, modal)
      };
      mine.view = ANSWERS[question.answer](ctx, question, q, { msg, hint, on: callbacks(mine) });
      body.append(question.card(q), ...mine.view.body);
      foot.append(left, ...mine.view.foot);
      paintAttempts();
      host.show(mine.overlay);
      freeze.start();
      setTimeout(focus, 40);
      if (session.settings.autoSpeak && q.pron && document.visibilityState === "visible") setTimeout(() => {
        if (asking(mine)) q.pron.play();
      }, 300);
    }
    host.on("keydown", (e) => {
      if (lock && !lock.done && lock.view.onKey) lock.view.onKey(e);
    });
    return {
      show,
      hide,
      focus,
      /** Đang ở màn "đúng rồi" của từ này */
      isDone: (wordId) => !!lock && lock.done && lock.wordId === wordId
    };
  }

  // src/features/lock/guard.js
  var BLOCKED = [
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
    "auxclick",
    "contextmenu",
    "pointerdown",
    "pointerup",
    "touchstart",
    "touchmove",
    "touchend",
    "dragstart",
    "drop",
    "focusin",
    "submit"
  ];
  function guardPage({ isLocked, isOurs, onEscape }) {
    const guard = (e) => {
      if (!isLocked() || isOurs(e)) return;
      e.stopImmediatePropagation();
      if (e.cancelable) e.preventDefault();
      if (e.type === "focusin") setTimeout(onEscape, 0);
    };
    for (const t of BLOCKED) window.addEventListener(t, guard, { capture: true, passive: false });
    return () => {
      for (const t of BLOCKED) window.removeEventListener(t, guard, true);
    };
  }

  // src/features/lock/lock.css
  var lock_default = "/* Màn hình khóa */\n.blanket{position:fixed;inset:0;pointer-events:auto;display:flex;align-items:center;justify-content:center;padding:16px;\n  background:var(--blanket);animation:fade .15s ease}\n.modal{width:min(480px,100%);max-height:calc(100vh - 32px);overflow:auto;background:var(--surface-overlay);color:var(--text);\n  border-radius:8px;box-shadow:var(--shadow-overlay);display:flex;flex-direction:column;font-size:14px;line-height:20px;\n  animation:rise .2s cubic-bezier(.15,1,.3,1)}\n.mhead{display:flex;align-items:center;gap:8px;padding:24px 24px 2px}\n.mtitle{margin:0;font-size:20px;line-height:24px;font-weight:600;color:var(--text)}\n.lockinfo{margin-left:auto;display:inline-flex;align-items:center;gap:4px;font-size:12px;line-height:16px;color:var(--text-subtlest)}\n.mbody{padding:16px 24px 2px}\n.mfoot{display:flex;align-items:center;justify-content:flex-end;gap:8px;padding:20px 24px 24px}\n.mfoot .left{margin-right:auto;font-size:12px;line-height:16px;color:var(--text-subtlest)}\n.wordcard{background:var(--surface-sunken);border-radius:6px;padding:20px 16px 16px;text-align:center;margin-bottom:16px}\n.word{font-size:28px;line-height:32px;font-weight:600;color:var(--text);word-break:break-word}\n.word.vi{font-size:22px;line-height:28px}\n.word.small{font-size:24px;line-height:28px}\n.meta{display:flex;align-items:center;justify-content:center;gap:6px;flex-wrap:wrap;margin-top:6px;font-size:12px;line-height:16px;color:var(--text-subtle)}\n.meta .note-text{white-space:pre-line;max-width:100%}\n.sentence{font-size:18px;line-height:28px;color:var(--text);margin:4px 0}\n.blank{display:inline-block;min-width:72px;border-bottom:2px solid var(--brand);margin:0 4px;height:22px;vertical-align:baseline}\n.trans{font-size:12px;line-height:16px;color:var(--text-subtlest);font-style:italic;margin-top:6px}\n.hint{font-size:12px;line-height:16px;color:var(--text-subtlest);margin-top:6px}\n.hint:empty{display:none}\n.hint code{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;background:var(--neutral);color:var(--text);padding:2px 6px;border-radius:3px;\n  font-size:13px;letter-spacing:1px;display:inline-block;margin:2px 0}\n.hint b{color:var(--text)}\n.hint .forgot-tip{margin-top:4px}\n.hint .forgot-tip:first-child{margin-top:0}\n.meaning{font-size:16px;line-height:24px;color:var(--text);margin-top:8px}\n.stats{display:flex;justify-content:center;gap:16px;font-size:12px;line-height:16px;color:var(--text-subtlest);margin-top:12px}\n.stats b{color:var(--text);font-weight:600}\n.choices{display:grid;gap:8px}\n.opt{display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:10px 12px;border:1px solid var(--border);border-radius:3px;\n  background:var(--surface);color:var(--text);font-size:14px;line-height:20px;cursor:pointer;transition:background .1s,border-color .1s}\n.opt:hover{background:var(--surface-hovered);border-color:var(--border-input)}\n.opt .key{width:24px;height:24px;flex:none;border-radius:3px;background:var(--neutral);color:var(--text-subtle);font-size:12px;font-weight:600;\n  display:inline-flex;align-items:center;justify-content:center}\n.opt.wrong{border-color:var(--danger-bold);background:var(--danger-bg);color:var(--danger-text);cursor:not-allowed}\n.opt.right{border-color:var(--success-bold);background:var(--success-bg);color:var(--success-text)}\n.kbd-tip{font-size:12px;color:var(--text-subtlest)}\n.speak{display:flex;flex-direction:column;align-items:center;gap:8px;padding:4px 0 4px}\n.mic-big{width:64px;height:64px;border-radius:50%;border:0;cursor:pointer;background:var(--brand);color:var(--text-inverse);\n  display:inline-flex;align-items:center;justify-content:center;transition:transform .15s,background .15s}\n.mic-big:hover{background:var(--brand-hovered);transform:scale(1.04)}\n.mic-big.rec{background:var(--danger-bold);animation:pulse-red 1.2s infinite}\n.mic-big.busy{background:var(--neutral-hovered);color:var(--text-subtle);cursor:progress}\n.mic-label{font-size:12px;line-height:16px;color:var(--text-subtle);text-align:center}\n.shake{animation:shake .38s}\n";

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
  function keepInside(card) {
    const r = card.getBoundingClientRect(), over = r.bottom - (window.innerHeight - M);
    if (over > 0) card.style.top = `${Math.max(M, r.top - over)}px`;
  }
  function createPlacer(card, rect, every = 150) {
    let last = 0, timer = null, held = false;
    const now = () => {
      clearTimeout(timer);
      timer = null;
      last = Date.now();
      if (held) keepInside(card);
      else placeNear(card, rect);
    };
    return {
      now,
      soon() {
        const wait = every - (Date.now() - last);
        if (wait <= 0) now();
        else if (!timer) timer = setTimeout(now, wait);
      },
      /** Người dùng vừa tự chỉnh hộp: từ giờ không dời về cạnh chữ nữa */
      hold() {
        held = true;
      },
      stop() {
        clearTimeout(timer);
        timer = null;
      }
    };
  }

  // src/features/ocr/boxes.js
  var WHITE = [255, 255, 255];
  function overlap(a, b) {
    const iw = Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
    const ih = Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0]));
    const inter = iw * ih;
    if (!inter) return 0;
    const areaA = Math.max(0, a[3] - a[1]) * Math.max(0, a[2] - a[0]);
    const areaB = Math.max(0, b[3] - b[1]) * Math.max(0, b[2] - b[0]);
    return inter / (areaA + areaB - inter || 1);
  }
  function shouldList(blocks, rect) {
    const boxes = blocks.map((b) => b.box).filter((b) => Array.isArray(b) && b.length === 4 && b[2] > b[0] && b[3] > b[1]);
    if (!boxes.length || rect.w < 60 || rect.h < 24) return true;
    let pairs = 0, clash = 0;
    boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => {
      pairs++;
      if (overlap(a, b) > 0.5) clash++;
    }));
    return pairs > 0 && clash / pairs > 0.4;
  }
  function edgeColor({ data, width: W, height: H }, { x0, y0, x1, y1 }, pad) {
    const xs = Math.max(0, Math.floor(x0) - pad), xe = Math.min(W - 1, Math.ceil(x1) + pad);
    const ys = Math.max(0, Math.floor(y0) - pad), ye = Math.min(H - 1, Math.ceil(y1) + pad);
    const rs = [], gs = [], bs = [];
    const take = (x, y) => {
      const i = (y * W + x) * 4;
      rs.push(data[i]);
      gs.push(data[i + 1]);
      bs.push(data[i + 2]);
    };
    for (let x = xs; x <= xe; x++) {
      take(x, ys);
      if (ye !== ys) take(x, ye);
    }
    for (let y = ys + 1; y < ye; y++) {
      take(xs, y);
      if (xe !== xs) take(xe, y);
    }
    if (!rs.length) return WHITE;
    const med = (arr) => {
      arr.sort((p, q) => p - q);
      return arr[arr.length >> 1];
    };
    return [med(rs), med(gs), med(bs)];
  }
  function snap({ data, width: W, height: H }, b, scale) {
    const lum = (x, y) => {
      const i = (y * W + x) * 4;
      return (data[i] * 3 + data[i + 1] * 6 + data[i + 2]) / 10;
    };
    const edge = (x, y) => Math.abs(lum(x + 1, y) - lum(x, y)) > 22;
    const bh = b.y1 - b.y0, m = Math.max(4 * scale, Math.min(bh * 0.6, 14 * scale));
    const xa = Math.max(0, Math.floor(b.x0)), xb = Math.min(W - 2, Math.ceil(b.x1));
    const ya = Math.max(0, Math.floor(b.y0 - m)), yb = Math.min(H - 1, Math.ceil(b.y1 + m));
    const runs = [];
    let cur = null;
    for (let y = ya; y <= yb; y++) {
      let n = 0;
      for (let x = xa; x <= xb && n < 2; x++) if (edge(x, y)) n++;
      if (n >= 2) {
        if (cur && y - cur.b <= 1 + Math.round(scale)) cur.b = y;
        else runs.push(cur = { a: y, b: y });
      }
    }
    const lines = runs.filter((r) => r.b - r.a + 1 >= 5 * scale).map((r) => ({ ...r, h: r.b - r.a + 1, over: Math.min(r.b + 1, b.y1) - Math.max(r.a, b.y0) }));
    if (!lines.length) return null;
    let pick = lines.filter((r) => r.over >= r.h * 0.5);
    if (!pick.length) pick = [lines.reduce((p, r) => r.over > p.over ? r : p)];
    const y0 = pick[0].a, y1 = pick[pick.length - 1].b + 1;
    const hs = pick.map((r) => r.h).sort((p, q) => p - q), lineH = hs[hs.length >> 1];
    const ink = (x) => {
      for (const r of pick) for (let y = r.a; y <= r.b; y++) if (edge(x, y)) return true;
      return false;
    };
    const gap = lineH * 0.8;
    let x0 = xa, x1 = xb;
    while (x0 < x1 && !ink(x0)) x0++;
    while (x1 > x0 && !ink(x1)) x1--;
    for (let x = x0 - 1; x >= 0 && x0 - x <= gap; x--) if (ink(x)) x0 = x;
    for (let x = x1 + 1; x < W - 1 && x - x1 <= gap; x++) if (ink(x)) x1 = x;
    let free = x1 + 1;
    while (free < W - 1 && free - x1 < (x1 - x0) * 0.6 && !ink(free)) free++;
    return { x0, y0, x1: x1 + 2, y1, lineH, room: Math.max(0, free - x1 - gap) };
  }
  function grow(pixels, boxes, scale) {
    const hit = (a, b) => Math.min(a.x1, b.x1) > Math.max(a.x0, b.x0) && Math.min(a.y1, b.y1) > Math.max(a.y0, b.y0);
    for (const p of boxes) {
      if (!p || !p.lineH) continue;
      for (const up of [true, false]) {
        for (let n = 0; n < 4; n++) {
          const L = p.lineH, y0 = up ? p.y0 - L * 1.7 : p.y1 + L * 0.2;
          if (y0 + L * 1.5 < 0 || y0 > pixels.height) break;
          const c = snap(pixels, { x0: p.x0, x1: p.x1, y0, y1: y0 + L * 1.5 }, scale);
          if (!c) break;
          const gap = up ? p.y0 - c.y1 : c.y0 - p.y1;
          if (gap < 0 || gap > L * 1.1 || c.lineH < L * 0.7 || c.lineH > L * 1.4 || Math.abs(c.x0 - p.x0) > L) break;
          if (boxes.some((q) => q && q !== p && hit(q, c))) break;
          p.y0 = Math.min(p.y0, c.y0);
          p.y1 = Math.max(p.y1, c.y1);
          p.x1 = Math.max(p.x1, c.x1);
          p.room = Math.min(p.room, c.room);
        }
      }
    }
  }
  function layout(blocks, pixels, { width, height, scale }) {
    const boxes = blocks.map(({ box: box2 }) => {
      if (!Array.isArray(box2) || box2.length !== 4) return null;
      const [ymin, xmin, ymax, xmax] = box2;
      const p = { x0: xmin / 1e3 * width, y0: ymin / 1e3 * height, x1: xmax / 1e3 * width, y1: ymax / 1e3 * height };
      if (p.x1 - p.x0 < 1 || p.y1 - p.y0 < 1) return null;
      return pixels && snap(pixels, p, scale) || p;
    });
    if (pixels) grow(pixels, boxes, scale);
    const pad = Math.max(1, Math.round(2 * scale));
    return { boxes, colors: boxes.map((p) => pixels && p ? edgeColor(pixels, p, pad) : WHITE) };
  }

  // src/features/ocr/draw.js
  var FONT = 'system-ui, "Segoe UI", Roboto, Arial, sans-serif';
  function wrap(ctx, text, maxW) {
    const out = [];
    for (const para of String(text || "").split("\n")) {
      const words = para.split(/\s+/).filter(Boolean);
      if (!words.length) {
        out.push("");
        continue;
      }
      let line = "";
      for (const word of words) {
        const test = line ? `${line} ${word}` : word;
        if (line && ctx.measureText(test).width > maxW) {
          out.push(line);
          line = word;
        } else line = test;
      }
      if (line) out.push(line);
    }
    return out;
  }
  function ellipsize(ctx, line, maxW) {
    if (ctx.measureText(line).width <= maxW) return line;
    let s = line;
    while (s.length > 1 && ctx.measureText(`${s}…`).width > maxW) s = s.slice(0, -1);
    return `${s}…`;
  }
  function drawTranslation(ctx, picture) {
    const { width: W, height: H, scale, blocks, boxes, colors } = picture;
    const pad = Math.max(1, Math.round(2 * scale));
    boxes.forEach((p, i) => {
      if (!p) return;
      const col = colors[i];
      ctx.fillStyle = `rgb(${col[0]},${col[1]},${col[2]})`;
      ctx.fillRect(p.x0 - pad, p.y0 - pad, p.x1 - p.x0 + pad * 2, p.y1 - p.y0 + pad * 2);
    });
    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i], p = boxes[i];
      if (!b || !p) continue;
      const { x0, y0 } = p, bh = p.y1 - y0, bw = Math.min(W - x0, p.x1 - x0 + (p.room || 0));
      const col = colors[i];
      const text = String(b.vi || b.en || "").trim();
      if (!text) continue;
      const lum = (0.2126 * col[0] + 0.7152 * col[1] + 0.0722 * col[2]) / 255;
      ctx.fillStyle = lum > 0.55 ? "#111" : "#fff";
      ctx.textBaseline = "top";
      const enLines = Math.max(1, String(b.en || "").split("\n").length);
      const minFs = Math.max(9 * scale, 1);
      let maxH = bh * 1.3;
      if (p.lineH) {
        const below = boxes.filter((q) => q && q !== p && q.y0 >= p.y1 && q.x0 < x0 + bw && q.x1 > x0).map((q) => q.y0 - pad);
        maxH = Math.max(maxH, Math.min(H, bh + y0 + p.lineH * 3, ...below) - y0);
      }
      let fs = Math.max(minFs, p.lineH ? p.lineH / (/[gjpqy(),;]/.test(b.en) ? 0.97 : 0.74) : Math.min(bh / enLines * 0.8, bh * 0.95));
      let lines, lh, maxLines;
      for (; ; ) {
        ctx.font = `${fs}px ${FONT}`;
        lines = wrap(ctx, text, bw);
        lh = fs * 1.25;
        maxLines = Math.max(1, Math.floor(maxH / lh));
        if (lines.length <= maxLines || fs <= minFs) break;
        fs = Math.max(minFs, fs - Math.max(0.5, fs * 0.08));
      }
      if (lines.length > maxLines) {
        lines = lines.slice(0, maxLines);
        lines[maxLines - 1] = ellipsize(ctx, `${lines[maxLines - 1]} …`, bw);
      }
      const totalH = lines.length * lh;
      let ty = y0 + (bh - totalH) / 2;
      if (lines.length > 1 && (ty < y0 || ty + totalH > y0 + maxH)) ty = y0;
      for (let n = 0; n < lines.length; n++) ctx.fillText(lines[n], x0, ty + n * lh);
    }
  }

  // src/features/ocr/picture.js
  var loadImage = (src) => new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
  var list = (a, ok) => (Array.isArray(a) ? a : []).filter(ok);
  async function readPicture(r, rect) {
    const img = await loadImage(r.image);
    if (!img) return null;
    const blocks = list(r.blocks, (b) => b && typeof b === "object");
    const joined = (key) => blocks.map((b) => b[key] || "").filter(Boolean).join("\n");
    const width = img.naturalWidth || r.width || 1, height = img.naturalHeight || r.height || 1;
    const picture = {
      img,
      width,
      height,
      scale: width / Math.max(1, rect.w),
      blocks,
      words: list(r.words, (w) => w && w.en),
      text: typeof r.fullText === "string" ? r.fullText : joined("en"),
      vi: typeof r.fullVi === "string" ? r.fullVi : joined("vi"),
      preferList: shouldList(blocks, rect),
      boxes: [],
      colors: []
    };
    const canvas = blankCanvas(picture), ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0);
    let pixels = null;
    try {
      pixels = ctx.getImageData(0, 0, width, height);
    } catch (e) {
    }
    Object.assign(picture, layout(blocks, pixels, picture));
    return picture;
  }
  function blankCanvas({ width, height }) {
    const c = h("canvas", { class: "ocrlayer", "aria-hidden": "true" });
    c.width = width;
    c.height = height;
    return c;
  }
  function paint(canvas, picture, translated) {
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(picture.img, 0, 0);
    if (translated) drawTranslation(ctx, picture);
  }
  function pictureLayer(picture, rect) {
    const c = blankCanvas(picture);
    c.style.width = `${rect.w}px`;
    c.style.height = `${rect.h}px`;
    return c;
  }
  function toBlob(picture) {
    const c = blankCanvas(picture);
    paint(c, picture, true);
    return new Promise((resolve) => {
      try {
        c.toBlob(resolve, "image/png");
      } catch (e) {
        resolve(null);
      }
    });
  }
  async function copyPicture(picture) {
    if (typeof ClipboardItem === "undefined" || !navigator.clipboard || !navigator.clipboard.write) return false;
    const blob = await toBlob(picture);
    if (!blob) return false;
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      return true;
    } catch (e) {
      return false;
    }
  }
  async function downloadPicture(picture) {
    const blob = await toBlob(picture);
    if (!blob) return false;
    const url = URL.createObjectURL(blob);
    const a = h("a", { href: url, download: `vocab-lock-dich-${Date.now()}.png` });
    a.style.display = "none";
    (document.body || document.documentElement).appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4e3);
    return true;
  }

  // src/features/ocr/region-picker.js
  var MIN = 12;
  var clamp = (v, max) => Math.max(0, Math.min(v, max));
  function createRegionPicker({ host, stage }, onPick) {
    let layer = null;
    function close() {
      if (layer) layer.remove();
      layer = null;
    }
    function open() {
      if (!stage.claim()) return;
      const outline = h("div", { class: "ocrrect", hidden: true }), size = h("div", { class: "ocrsize", hidden: true });
      let from = null, to = null;
      const region = () => {
        const vw = window.innerWidth, vh = window.innerHeight;
        const x = clamp(Math.min(from.x, to.x), vw), y = clamp(Math.min(from.y, to.y), vh);
        return { x, y, w: clamp(Math.max(from.x, to.x), vw) - x, h: clamp(Math.max(from.y, to.y), vh) - y };
      };
      const paint2 = () => {
        const r = region();
        outline.hidden = false;
        Object.assign(outline.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` });
        size.hidden = r.w < 20 && r.h < 20;
        size.textContent = `${Math.round(r.w)} × ${Math.round(r.h)}`;
        const below = r.y + r.h + 6;
        size.style.left = `${Math.max(4, Math.min(r.x + r.w - 44, window.innerWidth - 84))}px`;
        size.style.top = `${below > window.innerHeight - 24 ? Math.max(4, r.y - 26) : below}px`;
      };
      layer = h("div", {
        class: "ocrsel",
        onpointerdown(e) {
          if (e.button !== 0 || e.isPrimary === false) return;
          e.preventDefault();
          from = to = { x: e.clientX, y: e.clientY };
          try {
            layer.setPointerCapture(e.pointerId);
          } catch (err) {
          }
          paint2();
        },
        onpointermove(e) {
          if (!from) return;
          to = { x: e.clientX, y: e.clientY };
          paint2();
        },
        onpointerup() {
          if (!from) return;
          const r = region();
          close();
          if (r.w >= MIN && r.h >= MIN) onPick({ x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.w), h: Math.round(r.h) });
        },
        onpointercancel: close,
        oncontextmenu(e) {
          e.preventDefault();
          e.stopPropagation();
          close();
        }
      }, h("div", { class: "ocrhint" }, "Kéo để chọn vùng cần dịch · Esc để huỷ"), outline, size);
      host.show(layer);
    }
    return stage.add({ open, close, get isOpen() {
      return !!layer;
    } });
  }

  // src/features/ocr/ocr.js
  var M2 = 8;
  var WAIT_MS = 250;
  var MODES = [["vi", "Bản dịch"], ["src", "Gốc"], ["list", "Danh sách"]];
  function createOcr(ctx, { save }) {
    const { send, session, host, stage } = ctx;
    let job = null;
    const picker = createRegionPicker(ctx, run);
    const spacer2 = () => h("span", { class: "grow" });
    function clearWaiting(j) {
      clearTimeout(j.timer);
      for (const k of ["frame", "card"]) if (j[k]) {
        j[k].remove();
        j[k] = null;
      }
    }
    function close() {
      if (!job) return;
      const j = job;
      job = null;
      clearWaiting(j);
      for (const k of ["canvas", "toolbar", "list"]) if (j[k]) j[k].remove();
    }
    function showCard(j, body, foot = []) {
      clearWaiting(j);
      j.card = h(
        "div",
        { class: "tpop ocrbox", role: "dialog", "aria-label": "Dịch vùng chọn" },
        h("div", { class: "phead" }, h("h2", { class: "ptitle" }, "Dịch vùng chọn"), closeBtn(close)),
        h("div", { class: "pbody" }, body),
        h("div", { class: "pfoot" }, foot)
      );
      host.show(j.card);
      const { x, y, w, h: ht } = j.rect;
      placeNear(j.card, { left: x, top: y, right: x + w, bottom: y + ht });
    }
    const settingsBtn2 = () => btn("Mở cài đặt AI", { kind: "primary", onclick: () => {
      send({ type: "openOptions", page: "ai" });
      close();
    } });
    function showWaiting(j) {
      showCard(j, message("ai", `${session.aiName} đang đọc ảnh…`, { loading: true }));
      j.frame = h("div", { class: "ocrframe" });
      j.frame.style.width = `${j.rect.w}px`;
      j.frame.style.height = `${j.rect.h}px`;
      host.show(j.frame);
      follow();
    }
    const showError2 = (j, r) => showCard(
      j,
      message("error", r && r.error || `Không dịch được vùng đã chọn bằng ${session.aiName}.`),
      [spacer2(), r && (r.code === "no-vision" || r.code === "no-key") ? settingsBtn2() : null]
    );
    async function run(rect) {
      await afterTwoFrames();
      if (!stage.claim()) return;
      const j = job = { rect, sx: window.scrollX, sy: window.scrollY, mode: "vi" };
      const hasAi = await session.hasAi();
      if (job !== j) return;
      if (!hasAi) return showCard(j, message("info", "Chưa cấu hình mô hình AI"), [spacer2(), settingsBtn2()]);
      j.timer = setTimeout(() => {
        if (job === j) showWaiting(j);
      }, WAIT_MS);
      const r = await send({ type: "aiOcr", rect, dpr: window.devicePixelRatio || 1, vw: window.innerWidth, vh: window.innerHeight });
      clearTimeout(j.timer);
      if (job !== j) return;
      if (!r || !r.ok) return showError2(j, r);
      const picture = await readPicture(r, rect);
      if (job !== j) return;
      if (!picture) return showError2(j, { error: "Không đọc được ảnh vùng đã chọn." });
      clearWaiting(j);
      j.picture = picture;
      j.canvas = pictureLayer(picture, rect);
      j.toolbar = toolbar(j);
      host.show(j.canvas);
      host.show(j.toolbar);
      setMode(j, picture.preferList ? "list" : "vi");
    }
    function toolbar(j) {
      const { picture } = j;
      j.modeBtns = Object.fromEntries(MODES.map(([key, label]) => [key, h("button", { type: "button", onclick: () => setMode(j, key) }, label)]));
      return h(
        "div",
        { class: "ocrtop", role: "toolbar", "aria-label": "Công cụ dịch vùng" },
        h("div", { class: "seg", role: "group", "aria-label": "Chế độ hiển thị bản dịch" }, Object.values(j.modeBtns)),
        actionBtn("Sao chép ảnh", async () => {
          if (await copyPicture(picture)) return "Đã sao chép";
          return await downloadPicture(picture) ? "Đã tải ảnh" : "Không xuất được";
        }),
        btn("Tải ảnh", { kind: "subtle", icon: "download", onclick: () => {
          downloadPicture(picture);
        } }),
        actionBtn("Sao chép chữ", async () => {
          const text = (picture.vi || picture.text).trim();
          if (!text) return "Không có chữ";
          return await copyText(text) ? "Đã sao chép" : "Không sao chép được";
        }),
        closeBtn(close)
      );
    }
    function setMode(j, mode) {
      j.mode = mode;
      for (const [k, b] of Object.entries(j.modeBtns)) b.className = k === mode ? "on" : "";
      j.canvas.style.display = mode === "list" ? "none" : "block";
      if (mode !== "list") paint(j.canvas, j.picture, mode === "vi");
      else if (!j.list) j.list = host.show(listPanel(j.picture));
      if (j.list) j.list.hidden = mode !== "list";
      follow();
    }
    function listPanel({ blocks, words, text, vi }) {
      const pairs = blocks.filter((b) => String(b.en || "").trim() || String(b.vi || "").trim());
      const body = h(
        "div",
        {},
        pairs.length ? h("div", { class: "ocrpairs" }, pairs.map((b) => h("div", { class: "ocrpair" }, h("div", { class: "en" }, b.en || ""), h("div", { class: "vi" }, b.vi || "")))) : h("div", { class: "ocrnone" }, "Không thấy chữ nào trong vùng đã chọn."),
        words.length ? h("div", { class: "twords" }, h("div", { class: "prompt" }, "Từ nên học"), words.map((w) => wordRow(w, () => {
          close();
          save(w.en, { context: text.slice(0, 400), pre: { vi: w.vi } });
        }))) : null
      );
      const canExplain = text.trim() && session.caps.llm;
      return h(
        "div",
        { class: "ocrlist", role: "dialog", "aria-label": "Danh sách bản dịch" },
        body,
        h("div", { class: "pfoot" }, spacer2(), canExplain ? explainBtn(ctx, body, () => ({ en: text, vi, context: "" })) : null)
      );
    }
    function follow() {
      if (!job) return;
      const { rect, canvas, frame, toolbar: bar, list: list2, mode } = job;
      const x = rect.x - (window.scrollX - job.sx), y = rect.y - (window.scrollY - job.sy);
      const put = (el, left2, top2) => {
        el.style.left = `${left2}px`;
        el.style.top = `${top2}px`;
      };
      for (const el of [canvas, frame]) if (el) put(el, x, y);
      if (!bar) return;
      const vw = window.innerWidth, vh = window.innerHeight, bh = bar.offsetHeight;
      const left = Math.max(M2, Math.min(x, vw - bar.offsetWidth - M2)), above = y - bh - M2;
      let top = y + rect.h + M2;
      if (top + bh > vh - M2) top = above >= M2 ? above : Math.max(M2, Math.min(top, vh - bh - M2));
      put(bar, left, top);
      if (!list2 || mode !== "list") return;
      const lh = list2.offsetHeight;
      let at = top + bh + M2;
      if (at + lh > vh - M2) at = top - lh - M2;
      if (at < M2) at = Math.max(M2, vh - lh - M2);
      put(list2, Math.max(M2, Math.min(left, vw - list2.offsetWidth - M2)), at);
    }
    return stage.add({ start: picker.open, picker, close, follow, get isOpen() {
      return !!job;
    } });
  }

  // src/features/ocr/ocr.css
  var ocr_default = "/* Dịch vùng màn hình (OCR) */\n.ocrsel{position:fixed;inset:0;pointer-events:auto;cursor:crosshair;background:rgba(0,0,0,.25);\n  touch-action:none;user-select:none;-webkit-user-select:none}\n.ocrhint{position:fixed;top:14px;left:50%;transform:translateX(-50%);pointer-events:none;max-width:calc(100vw - 32px);\n  padding:6px 12px;border-radius:3px;background:var(--surface-overlay);color:var(--text);box-shadow:var(--shadow-overlay);\n  font-size:13px;line-height:20px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.ocrrect{position:fixed;pointer-events:none;border:2px solid var(--brand);border-radius:2px;\n  box-shadow:0 0 0 1px #FFFFFF80,0 2px 8px #091E4233}\n.ocrsize{position:fixed;pointer-events:none;padding:2px 6px;border-radius:3px;background:var(--brand);color:var(--text-inverse);\n  font-size:11px;line-height:16px;font-weight:600;white-space:nowrap;box-shadow:var(--shadow-overlay)}\n.ocrframe{position:fixed;pointer-events:none;border:2px solid var(--brand);border-radius:2px;box-shadow:0 0 0 1px #FFFFFF60}\n.ocrlayer{position:fixed;pointer-events:none;display:block;border-radius:2px}\n.ocrtop{position:fixed;pointer-events:auto;display:flex;align-items:center;gap:4px;max-width:calc(100vw - 16px);\n  padding:6px;background:var(--surface-overlay);color:var(--text);border-radius:8px;box-shadow:var(--shadow-overlay);\n  font-size:14px;line-height:20px;overflow-x:auto;animation:drop .18s cubic-bezier(.15,1,.3,1)}\n.ocrtop .btn{height:28px;padding:0 8px;font-size:12px}\n.ocrtop .ibtn{width:28px;height:28px}\n.seg{display:inline-flex;flex:none;background:var(--neutral);border-radius:3px;padding:2px}\n.seg button{flex:none;border:0;border-radius:2px;background:transparent;color:var(--text-subtle);cursor:pointer;\n  font-size:12px;line-height:16px;font-weight:600;padding:4px 8px;white-space:nowrap}\n.seg button:hover{color:var(--text)}\n.seg button.on{background:var(--surface-overlay);color:var(--text);box-shadow:0 1px 1px #091E4233}\n.ocrbox{width:min(300px,calc(100vw - 16px))}\n.ocrlist{position:fixed;pointer-events:auto;width:min(380px,calc(100vw - 16px));max-height:50vh;overflow:auto;\n  background:var(--surface-overlay);color:var(--text);border-radius:8px;box-shadow:var(--shadow-overlay);\n  font-size:13px;line-height:18px;animation:drop .18s cubic-bezier(.15,1,.3,1)}\n.ocrpairs{padding:6px 0}\n.ocrpair{padding:6px 12px}\n.ocrpair + .ocrpair{border-top:1px solid var(--border)}\n.ocrpair .en{color:var(--text-subtle)}\n.ocrpair .vi{color:var(--text);font-weight:500;margin-top:2px}\n.ocrnone{padding:12px;color:var(--text-subtlest)}\n.ocrlist .twords{margin:0;padding:10px 12px;border-top:1px solid var(--border)}\n.ocrlist .pfoot{padding:8px 12px 12px;border-top:1px solid var(--border)}\n";

  // src/core/words/word.js
  var EXTRA_FIELDS = ["pos", "example", "exampleVi", "reading", "ipaAI", "ipaCustom", "context"];

  // src/ui/machine-names.js
  var MACHINE_NAMES = { google: "Google Dịch", microsoft: "Microsoft Translator" };

  // src/features/save-word/save-box.js
  var pickExtras = (from) => Object.fromEntries(EXTRA_FIELDS.filter((f) => from && from[f]).map((f) => [f, from[f]]));
  function createSaveBox(ctx) {
    const { send, session, host, stage } = ctx;
    let box2 = null;
    function close() {
      if (box2) box2.remove();
      box2 = null;
    }
    async function open(text, { context = "", pre = null } = {}) {
      if (!stage.claim()) return;
      text = clean(text, 120);
      context = clean(context, 400);
      const { words } = await session.refresh();
      if (!stage.claim()) return;
      const existing = text ? words.find((w) => wordKey(w.en) === wordKey(text)) : null;
      const en = h("input", { type: "text", placeholder: "vd: ubiquitous", value: text, autocomplete: "off", spellcheck: "false" });
      const vi = h("input", { type: "text", placeholder: "vd: phổ biến, có mặt khắp nơi", autocomplete: "off" });
      const note = h("textarea", { rows: "2", placeholder: "Ghi chú riêng của bạn (Enter để xuống dòng)" });
      const msg = h("div", { class: "imsg", "aria-live": "polite" });
      const aiPanel = h("div", { class: "aipanel", hidden: true });
      let extras = { ...pickExtras(existing), ...pickExtras(pre && pre.extras) };
      let viFromAi = false;
      if (existing) {
        vi.value = existing.vi;
        note.value = existing.note || "";
        setMsg(msg, "info", existing.learned ? "Từ này bạn đã thuộc — lưu lại sẽ đưa nó về danh sách đang học." : "Từ này đã có — sửa nghĩa nếu muốn cập nhật.");
      } else if (pre && pre.vi) {
        vi.value = clean(pre.vi, 300);
        viFromAi = true;
        setMsg(msg, "ai", `Đã điền nghĩa từ ${MACHINE_NAMES[pre.source] || session.aiName} — kiểm tra lại rồi bấm Lưu.`);
      }
      const pron = pronRow(ctx, () => en.value, { readingText: extras.reading });
      if (pre) pron.setAi({ ipa: extras.ipaAI, reading: extras.reading });
      fillAiPanel(aiPanel, extras);
      async function suggest() {
        if (!en.value.trim()) {
          setMsg(msg, "error", "Nhập từ tiếng Anh trước đã.");
          en.focus();
          return;
        }
        aiBtn.disabled = true;
        setMsg(msg, "ai", `${session.aiName} đang tra từ…`, { loading: true });
        const r = await send({ type: "aiFill", en: en.value, context });
        if (box2 !== form) return;
        aiBtn.disabled = false;
        if (!r || !r.ok) return setMsg(msg, "error", r && r.error || `Không gọi được ${session.aiName}.`);
        if (!vi.value.trim() || viFromAi) {
          vi.value = r.vi;
          viFromAi = true;
        }
        extras = { ...extras, pos: r.pos, ipaAI: r.ipaAI, reading: r.reading, example: r.example, exampleVi: r.exampleVi };
        fillAiPanel(aiPanel, extras);
        pron.setAi({ ipa: r.ipaAI, reading: r.reading });
        setMsg(msg, "ai", `Đã điền gợi ý từ ${session.aiName} — kiểm tra lại rồi bấm Lưu.`);
        vi.focus();
      }
      async function save(e) {
        e.preventDefault();
        if (!en.value.trim() || !vi.value.trim()) {
          setMsg(msg, "error", "Nhập cả từ tiếng Anh và nghĩa tiếng Việt nhé.");
          (en.value.trim() ? vi : en).focus();
          return;
        }
        const r = await send({ type: "addWord", en: en.value, vi: vi.value, note: note.value, ...extras, context });
        if (!r || !r.ok) return setMsg(msg, "error", r && r.error || "Không lưu được, thử lại nhé.");
        setMsg(msg, "success", r.status === "updated" ? "Đã cập nhật." : "Đã lưu vào danh sách học.");
        setTimeout(() => {
          if (box2 === form) close();
        }, 900);
      }
      vi.addEventListener("input", () => {
        viFromAi = false;
      });
      let pronTimer = null;
      en.addEventListener("input", () => {
        extras = {};
        fillAiPanel(aiPanel, extras);
        clearTimeout(pronTimer);
        pronTimer = setTimeout(pron.refresh, 500);
      });
      const aiBtn = session.caps.llm ? btn("Gợi ý bằng AI", { kind: "discovery", icon: "sparkles", onclick: suggest }) : null;
      const form = h(
        "form",
        { class: "pop", role: "dialog", "aria-label": "Lưu từ vào Vocab Lock", onsubmit: save },
        h("div", { class: "phead" }, h("h2", { class: "ptitle" }, existing ? "Cập nhật từ" : "Lưu từ mới"), closeBtn(close)),
        h(
          "div",
          { class: "pbody" },
          field("Từ tiếng Anh", en),
          pron.row,
          field("Nghĩa tiếng Việt", vi, { helper: "Nhiều nghĩa thì cách nhau bằng dấu phẩy." }),
          field("Ghi chú", note, { optional: true }),
          aiPanel,
          msg
        ),
        h(
          "div",
          { class: "pfoot" },
          h("span", { class: "grow" }, aiBtn),
          btn("Hủy", { kind: "subtle", onclick: close }),
          btn("Lưu", { kind: "primary", type: "submit" })
        )
      );
      submitOnCtrlEnter(form);
      const grow2 = autoGrow(note, 160);
      box2 = host.show(form);
      grow2();
      setTimeout(() => (text ? vi : en).focus(), 30);
      if (aiBtn && text && !existing && (pre ? pre.aiFill : session.settings.aiAutoFill)) suggest();
    }
    host.on("keydown", (e) => {
      if (box2 && e.key === "Escape") close();
    });
    return stage.add({ open, close, get isOpen() {
      return !!box2;
    } });
  }

  // src/ui/resize.js
  var MIN_W = 240;
  var MIN_H = 140;
  var EDGES = ["n", "s", "e", "w", "ne", "nw", "se", "sw"];
  var between = (v, lo, hi) => Math.max(lo, Math.min(v, hi));
  function setSize(card, { w, h: height } = {}) {
    if (w) card.style.setProperty("--w", `${w}px`);
    if (height) card.style.setProperty("--h", `${height}px`);
  }
  function makeResizable(card, { onStart = () => {
  }, onEnd = () => {
  } } = {}) {
    function begin(e, edge) {
      if (e.button !== 0) return;
      e.preventDefault();
      const grip = e.currentTarget, r = card.getBoundingClientRect(), size = {};
      grip.setPointerCapture(e.pointerId);
      onStart();
      const move = (ev) => {
        const dx = ev.clientX - e.clientX, dy = ev.clientY - e.clientY;
        if (/e/.test(edge)) size.w = between(r.width + dx, MIN_W, window.innerWidth - MARGIN - r.left);
        if (/w/.test(edge)) {
          size.w = between(r.width - dx, MIN_W, r.right - MARGIN);
          card.style.left = `${r.right - size.w}px`;
        }
        if (/s/.test(edge)) size.h = between(r.height + dy, MIN_H, window.innerHeight - MARGIN - r.top);
        if (/n/.test(edge)) {
          size.h = between(r.height - dy, MIN_H, r.bottom - MARGIN);
          card.style.top = `${r.bottom - size.h}px`;
        }
        setSize(card, size);
        if (size.h) card.style.height = `${size.h}px`;
        else keepInside(card);
      };
      const end = () => {
        for (const [type, fn] of LISTEN) grip.removeEventListener(type, fn);
        if (size.w || size.h) onEnd(size);
      };
      const LISTEN = [["pointermove", move], ["pointerup", end], ["pointercancel", end]];
      for (const [type, fn] of LISTEN) grip.addEventListener(type, fn);
    }
    card.append(...EDGES.map((edge) => h("div", { class: `rz ${edge}`, "aria-hidden": "true", onpointerdown: (e) => begin(e, edge), onmousedown: (e) => e.preventDefault() })));
  }

  // src/features/translate/results.js
  var spacer = () => h("span", { class: "grow" });
  var isLong = (text) => String(text || "").length > 90 || /\n/.test(text || "");
  function textLines(text) {
    let gap = false;
    return text.split("\n").map((line) => {
      if (!line.trim()) {
        gap = true;
        return null;
      }
      const [, pad, mark, rest] = line.match(/^( *)(?:(\d{1,3}[.)]|[-–•*])\s+)?(.*)$/);
      const el = h("div", { class: `ln${mark ? " li" : ""}${gap ? " gap" : ""}` }, mark ? h("span", { class: "mk" }, /\d/.test(mark) ? mark : "•") : null, mark ? h("span", {}, rest) : rest);
      if (pad) el.style.paddingLeft = `${pad.length * 8}px`;
      gap = false;
      return el;
    });
  }
  var bigText = (text) => h("div", { class: isLong(text) ? "tbig long" : "tbig" }, .../\n/.test(text || "") ? textLines(text) : [text]);
  function detailBlock(detail) {
    const lines = String(detail || "").split("\n").map((l) => l.trim()).filter(Boolean);
    if (!lines.length) return null;
    return h("div", { class: "detail" }, lines.map((line) => {
      const m = line.match(/^([^:：]{1,30})[:：]\s*(.*)$/);
      return m && m[2].trim() ? h("div", { class: "dl" }, h("b", {}, m[1].trim()), ": ", m[2].trim()) : h("div", { class: "dl" }, line);
    }));
  }
  var fill = (el, ...kids) => el.replaceChildren(...kids.filter((k) => k != null && k !== false && k !== ""));
  var settingsBtn = (b) => btn("Mở cài đặt AI", { kind: "primary", onclick: b.actions.openAiSettings });
  var deepBtn = ({ session }, b, current) => b.deep || session.settings.aiNoThink === false ? null : btn("Dịch kỹ hơn", { onclick: () => b.actions.again({ deep: true, prev: current }) });
  var explain = (ctx, b, vi) => explainBtn(ctx, b.body, () => ({ en: b.text, vi, context: b.context }), { onResize: b.actions.resized });
  function showNoModel(ctx, b) {
    fill(b.body, message("info", "Chưa cấu hình mô hình AI"));
    fill(b.foot, spacer(), settingsBtn(b));
  }
  function showError({ session }, b, r) {
    fill(b.body, message("error", r && r.error || `Không gọi được ${session.aiName}.`));
    fill(b.foot, spacer(), r && r.code === "no-key" ? settingsBtn(b) : b.deep ? btn("Về bản dịch thường", { onclick: () => b.actions.again({ forceAi: true }) }) : null);
  }
  function showWord(ctx, b, r) {
    const pron = pronRow(ctx, () => b.text);
    pron.setAi({ ipa: r.ipaAI, reading: r.reading });
    fill(
      b.body,
      pron.row,
      r.pos || r.reading ? h("div", { class: "tmeta" }, r.pos ? lozenge(r.pos) : null, r.reading ? h("span", {}, `đọc: ${r.reading}`) : null) : null,
      r.vi ? bigText(r.vi) : null,
      detailBlock(r.detail),
      exampleBlock(r.example, r.exampleVi)
    );
    const extras = { pos: r.pos, ipaAI: r.ipaAI, reading: r.reading, example: r.example, exampleVi: r.exampleVi };
    fill(
      b.foot,
      btn("Lưu vào danh sách", { kind: "primary", onclick: () => b.actions.save(b.text, { vi: r.vi, extras }) }),
      spacer(),
      copyBtn(() => r.vi),
      deepBtn(ctx, b, r.vi),
      explain(ctx, b, r.vi)
    );
  }
  function showSentence(ctx, b, r) {
    const words = (Array.isArray(r.words) ? r.words : []).filter((w) => w && w.en);
    fill(
      b.body,
      r.translation ? bigText(r.translation) : null,
      detailBlock(r.detail),
      words.length ? h("div", { class: "twords" }, words.map((w) => wordRow(w, () => b.actions.save(w.en, { vi: w.vi }, b.text)))) : null
    );
    fill(b.foot, spacer(), copyBtn(() => r.translation), deepBtn(ctx, b, r.translation), explain(ctx, b, r.translation));
  }
  function showSaved(ctx, b, w) {
    const pron = pronRow(ctx, () => b.text, { readingText: w.reading });
    if (w.ipaAI) pron.setAi({ ipa: w.ipaAI, reading: w.reading });
    fill(
      b.body,
      pron.row,
      h("div", { class: "tmeta" }, w.pos ? lozenge(w.pos) : null, h("span", {}, "Đã lưu trong danh sách")),
      bigText(meanings(w.vi).join(", ") || w.vi),
      b.quick ? null : exampleBlock(w.example, w.exampleVi)
    );
    fill(
      b.foot,
      btn("Sửa", { onclick: () => b.actions.save(b.text, {}) }),
      spacer(),
      copyBtn(() => w.vi),
      btn("Dịch bằng AI", { onclick: () => b.actions.again({ quick: b.quick, forceAi: true }) })
    );
  }
  function showQuick(ctx, b) {
    let now = null, big = null, pron = null;
    const source = h("div", { "aria-live": "polite" });
    function first(r) {
      if (b.text.split(/\s+/).length <= 4) pron = pronRow(ctx, () => b.text, { readingText: r.reading });
      fill(b.body, pron ? pron.row : h("div", { class: "pron" }, speakerBtn(ctx.speak, () => b.text, "Nghe đọc")), big = bigText(r.vi), source);
      fill(
        b.foot,
        btn("Lưu", { kind: "primary", onclick: () => b.actions.save(b.text, { vi: now.vi, extras: { reading: now.reading }, source: now.source, aiFill: true }) }),
        spacer(),
        copyBtn(() => now.vi),
        btn("Chi tiết", { onclick: () => b.actions.again({}) })
      );
    }
    return (r, { waiting = false } = {}) => {
      const isFirst = !now;
      now = r;
      if (isFirst) first(r);
      else {
        const next = bigText(r.vi);
        big.replaceWith(next);
        big = next;
        if (r.reading && pron) pron.setAi({ reading: r.reading });
      }
      const machine = MACHINE_NAMES[r.source];
      if (waiting) return setMsg(source, "info", `${machine} dịch tạm · AI đang dịch…`, { loading: true });
      source.className = "imsg info";
      source.textContent = r.aiError ? `${machine} · AI chưa dịch được: ${r.aiError}` : machine ? `${machine} · bấm Chi tiết để AI dịch kỹ hơn` : `${ctx.session.aiName} · bấm Chi tiết để xem giải thích`;
    };
  }
  function showStreaming(b) {
    let line = null;
    return (text) => {
      if (!line) fill(b.body, line = bigText(""), message("ai", "Đang tải chi tiết…", { loading: true }));
      const next = bigText(text);
      line.replaceWith(next);
      line = next;
    };
  }

  // src/features/translate/selection.js
  var MAX = 1e3;
  var elementOf = (n) => n && n.nodeType === 1 ? n : n && n.parentElement;
  var box = (r) => ({ left: r.left, top: r.top, right: r.right, bottom: r.bottom });
  var visible = (r) => !!r && !!(r.width || r.height);
  function translatedSource(sel) {
    if (!sel || !sel.rangeCount || sel.isCollapsed) return null;
    const range = sel.getRangeAt(0), at = elementOf(range.commonAncestorContainer);
    const scope = at && (at.closest("vl-tr") || at.closest("vl-s"));
    if (!scope) return null;
    const list2 = scope.matches("vl-s") ? [scope] : [...scope.querySelectorAll("vl-s")].filter((s) => range.intersectsNode(s));
    return list2.map((s) => s.getAttribute("data-en") || "").filter(Boolean).join(" ") || null;
  }
  function numberOf(li, ol) {
    const items = [...ol.children].filter((n2) => n2.localName === "li");
    let n = ol.hasAttribute("start") ? ol.start : ol.reversed ? items.length : 1;
    for (const it of items) {
      if (it.hasAttribute("value")) n = it.value;
      if (it === li) break;
      n += ol.reversed ? -1 : 1;
    }
    return n;
  }
  function withListMarkers(text, range) {
    const lines = text.split("\n"), flat = lines.map((l) => clean(l, Infinity));
    const root = elementOf(range.commonAncestorContainer);
    if (!root || text.length > MAX || flat.filter(Boolean).length < 2) return text;
    let from = 0;
    for (const li of root.querySelectorAll("li")) {
      if (!range.intersectsNode(li) || getComputedStyle(li).listStyleType === "none") continue;
      const first = (li.innerText || "").split("\n").map((l) => clean(l, Infinity)).find(Boolean);
      if (!first) continue;
      const cutStart = li.contains(range.startContainer), cutEnd = li.contains(range.endContainer);
      const i = flat.findIndex((l, k) => k >= from && l && (l === first || cutStart && first.endsWith(l) || cutEnd && first.startsWith(l)));
      if (i < 0) continue;
      let depth = 0;
      for (let p = li.parentElement; p && p !== root && root.contains(p); p = p.parentElement) if (p.localName === "li") depth++;
      const list2 = li.parentElement;
      lines[i] = `${"  ".repeat(depth)}${list2 && list2.localName === "ol" ? `${numberOf(li, list2)}.` : "-"} ${flat[i]}`;
      from = i + 1;
    }
    return lines.join("\n");
  }
  function selectedText() {
    const sel = window.getSelection(), source = translatedSource(sel);
    if (source) return source;
    return (sel && sel.rangeCount ? withListMarkers(String(sel), sel.getRangeAt(0)) : "").trim();
  }
  function sourceOf(text) {
    const sel = window.getSelection(), squash = (s) => String(s || "").replace(/\s+/g, "");
    return translatedSource(sel) || (squash(text) === squash(sel) ? "" : text || "");
  }
  function selectionContext(text) {
    try {
      const sel = window.getSelection();
      if (!sel || !sel.rangeCount || !text) return "";
      if (text.includes("\n")) text = clean(String(sel), Infinity);
      let el = elementOf(sel.getRangeAt(0).commonAncestorContainer), ctx = "";
      for (let i2 = 0; i2 < 5 && el; i2++, el = el.parentElement) {
        ctx = clean(el.innerText || el.textContent || "", Infinity);
        if (ctx.length > text.length + 15) break;
      }
      const i = ctx.toLowerCase().indexOf(text.toLowerCase());
      if (i < 0) return clean(ctx, 300);
      const before = ctx.slice(0, i);
      const s = Math.max(before.lastIndexOf(". "), before.lastIndexOf("! "), before.lastIndexOf("? "));
      const e = ctx.slice(i + text.length).search(/[.!?](\s|$)/);
      const out = ctx.slice(s < 0 ? 0 : s + 2, e < 0 ? ctx.length : i + text.length + e + 1).trim();
      return clean(out.length > 300 ? ctx.slice(Math.max(0, i - 140), i + text.length + 140) : out, 300);
    } catch (e) {
      return "";
    }
  }
  function selectionRect() {
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount || sel.isCollapsed) return null;
    const r = sel.getRangeAt(0).getBoundingClientRect();
    return visible(r) ? box(r) : null;
  }
  function readSelection(isOurs) {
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

  // src/features/translate/bubble.js
  var SAVED_MAX = 120;
  var SIZE_KEY = "bubbleSize";
  function createBubble(ctx, { save }) {
    const { client, send, session, host, stage } = ctx;
    let bubble = null;
    function close() {
      if (!bubble) return;
      const b = bubble;
      bubble = null;
      b.placer.stop();
      if (b.stream) b.stream.cancel();
      b.card.remove();
    }
    const loadSizes = () => client.storage.get(SIZE_KEY).then((d) => d[SIZE_KEY] || {}, () => ({}));
    async function saveSize(kind, size) {
      const sizes = await loadSizes();
      await client.storage.set({ [SIZE_KEY]: { ...sizes, [kind]: { ...sizes[kind], ...size } } }).catch(() => {
      });
    }
    async function open(text, opts = {}) {
      if (!stage.claim()) return;
      text = cleanLayout(text || selectedText(), 1e3);
      if (!text) return;
      const { quick = false, deep = false, rect = selectionRect() } = opts;
      const context = typeof opts.context === "string" ? clean(opts.context, 400) : selectionContext(text);
      const body = h("div", { class: "pbody" }), foot = h("div", { class: "pfoot" });
      const kind = isLong(text) ? "long" : "short";
      const card = h(
        "div",
        { class: `tpop ${kind}${quick ? " quick" : ""}`, role: "dialog", "aria-label": "Dịch nhanh bằng AI" },
        h("div", { class: "phead" }, h("h2", { class: "ptitle" }, text), closeBtn(close)),
        body,
        foot
      );
      const placer = createPlacer(card, rect);
      const b = bubble = {
        text,
        context,
        quick,
        deep,
        card,
        body,
        foot,
        placer,
        stream: null,
        actions: {
          save(en, pre, from = context) {
            close();
            save(en, { context: from, pre });
          },
          again: (more) => open(text, { context, rect, ...more }),
          openAiSettings() {
            send({ type: "openOptions", page: "ai" });
            close();
          },
          resized: placer.now
        }
      };
      const stale = () => bubble !== b;
      makeResizable(card, { onStart: placer.hold, onEnd: (size) => saveSize(kind, size) });
      const show = (view, ...args) => {
        view(ctx, b, ...args);
        placer.now();
      };
      host.show(card);
      placer.now();
      loadSizes().then((sizes) => {
        if (!stale() && sizes[kind]) {
          setSize(card, sizes[kind]);
          placer.now();
        }
      });
      if (!opts.forceAi && !deep && text.length <= SAVED_MAX) {
        const saved = await client.getState().then((d) => d.words.find((w) => wordKey(w.en) === wordKey(text)), () => null);
        if (stale()) return;
        if (saved && saved.vi) return show(showSaved, saved);
      }
      if (quick) {
        body.append(message("info", "Đang dịch…", { loading: true }));
        placer.now();
        const update2 = showQuick(ctx, b);
        b.stream = client.stream({ type: "aiQuickMeaning", text, context }, (part) => {
          if (!stale() && part.r) {
            update2(part.r, { waiting: true });
            placer.now();
          }
        });
        const r2 = await b.stream;
        if (stale()) return;
        if (!r2 || !r2.ok) return show(showError, r2);
        update2(r2);
        return placer.now();
      }
      const hasAi = await session.hasAi();
      if (stale()) return;
      if (!hasAi) return show(showNoModel);
      if (deep && opts.prev) body.append(bigText(opts.prev));
      body.append(message("ai", deep ? `${session.aiName} đang dịch kỹ, lâu hơn bình thường một chút…` : `${session.aiName} đang dịch…`, { loading: true }));
      placer.now();
      const update = showStreaming(b);
      b.stream = client.stream({ type: "aiTranslate", text, context, deep }, (part) => {
        if (stale() || !part.text || part.field !== "translation" && part.field !== "vi") return;
        update(String(part.text));
        placer.soon();
      });
      const r = await b.stream;
      if (stale()) return;
      if (!r || !r.ok) return show(showError, r);
      show(r.mode === "sentence" ? showSentence : showWord, r);
    }
    return stage.add({ open, close, get isOpen() {
      return !!bubble;
    }, get isQuick() {
      return !!bubble && bubble.quick;
    } });
  }

  // src/features/translate/quick-button.js
  var SIZE = 30;
  var GAP = 6;
  var SHOW_MS = 6e3;
  function createQuickButton({ host, stage }, onPick) {
    let el = null, timer = null;
    function close() {
      clearTimeout(timer);
      if (el) el.remove();
      el = null;
    }
    function open(data) {
      close();
      const { rect } = data, vw = window.innerWidth, vh = window.innerHeight;
      el = h("button", {
        class: "qbtn",
        type: "button",
        title: "Dịch bằng AI",
        "aria-label": "Dịch bằng AI",
        onclick(e) {
          e.preventDefault();
          e.stopPropagation();
          close();
          onPick(data);
        }
      }, icon("sparkles", 16));
      const left = rect.right + GAP + SIZE > vw - 4 ? rect.left - SIZE - GAP : rect.right + GAP;
      el.style.left = `${Math.max(4, Math.min(left, vw - SIZE - 4))}px`;
      el.style.top = `${Math.max(4, Math.min(rect.bottom + GAP, vh - SIZE - 4))}px`;
      host.show(el);
      timer = setTimeout(close, SHOW_MS);
    }
    return stage.add({ open, close, get isOpen() {
      return !!el;
    } });
  }

  // src/features/translate/translate.css
  var translate_default = '/* Nút dịch nhanh cạnh chữ bôi đen + bong bóng dịch */\n.qbtn{position:fixed;width:30px;height:30px;flex:none;border:0;border-radius:50%;padding:0;cursor:pointer;pointer-events:auto;\n  display:inline-flex;align-items:center;justify-content:center;background:var(--brand);color:var(--text-inverse);\n  box-shadow:var(--shadow-overlay);animation:rise .12s cubic-bezier(.15,1,.3,1)}\n.qbtn:hover{background:var(--brand-hovered)}\n.qbtn:focus-visible{outline:2px solid var(--border-focused);outline-offset:2px}\n.tpop{position:fixed;width:min(var(--w,360px),calc(100vw - 16px));max-height:min(var(--h,70vh),calc(100vh - 16px));overflow:auto;pointer-events:auto;\n  background:var(--surface-overlay);color:var(--text);border-radius:8px;box-shadow:var(--shadow-overlay);font-size:14px;line-height:20px;\n  animation:drop .18s cubic-bezier(.15,1,.3,1)}\n.tpop .ptitle{word-break:break-word;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}\n.tpop .pfoot{flex-wrap:wrap;row-gap:8px}\n/* đầu + chân cố định, chỉ thân cuộn: nội dung dài không bị che, luôn thấy nút Lưu/Chi tiết */\n.tpop{display:flex;flex-direction:column;overflow:hidden}\n.tpop .phead,.tpop .pfoot{flex:none}\n.tpop .pbody{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding-bottom:4px;\n  margin-right:6px;padding-right:10px; /* chừa mép phải để kéo, không đè lên thanh cuộn */\n  scrollbar-width:thin;scrollbar-color:var(--text-subtlest) transparent}\n.tpop .pbody::-webkit-scrollbar{width:8px}\n.tpop .pbody::-webkit-scrollbar-thumb{background:var(--text-subtlest);border-radius:4px}\n.tpop.quick{width:min(var(--w,300px),calc(100vw - 16px))}\n.tpop.long{width:min(var(--w,480px),calc(100vw - 16px))}\n/* tay kéo đổi cỡ: bốn cạnh, bốn góc; hai góc dưới có vạch cho dễ thấy */\n.rz{position:absolute;touch-action:none;user-select:none}\n.rz.n,.rz.s{left:0;right:0;height:6px;cursor:ns-resize}\n.rz.e,.rz.w{top:0;bottom:0;width:6px;cursor:ew-resize}\n.rz.n{top:0}.rz.s{bottom:0}.rz.e{right:0}.rz.w{left:0}\n.rz.ne,.rz.nw,.rz.se,.rz.sw{width:14px;height:14px}\n.rz.ne{top:0;right:0;cursor:nesw-resize}.rz.nw{top:0;left:0;cursor:nwse-resize}\n.rz.se{bottom:0;right:0;cursor:nwse-resize}.rz.sw{bottom:0;left:0;cursor:nesw-resize}\n.rz.se::after,.rz.sw::after{content:"";position:absolute;bottom:4px;width:6px;height:6px;border:solid var(--text-subtlest);opacity:.7}\n.rz.se::after{right:4px;border-width:0 2px 2px 0;border-bottom-right-radius:3px}\n.rz.sw::after{left:4px;border-width:0 0 2px 2px;border-bottom-left-radius:3px}\n.rz:hover::after{opacity:1;border-color:var(--brand)}\n.tmeta{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:12px;line-height:16px;color:var(--text-subtle);margin-top:2px}\n.tbig{font-size:20px;line-height:28px;font-weight:600;color:var(--text);word-break:break-word;margin-top:4px}\n.tbig.long{font-size:15px;line-height:22px;font-weight:500}\n.tbig .gap,.tbig .li+.ln:not(.li){margin-top:10px}\n.tbig .li{display:flex;gap:8px;margin-top:4px}\n.tbig .li.gap{margin-top:10px}\n.tbig .mk{flex:none;min-width:14px;color:var(--text-subtle)}\n.tbig .li>:last-child{min-width:0}\n.detail{display:flex;flex-direction:column;gap:4px;margin-top:10px;font-size:13px;line-height:20px;color:var(--text-subtle)}\n.detail .dl b{color:var(--text);font-weight:600}\n';

  // src/features/translate/triggers.js
  var DOUBLE_MS = 400;
  function listenTriggers({ session, host, stage, saveBox }, { translate, offer }) {
    const blocked = (e) => stage.locked || saveBox.isOpen || host.hasEvent(e);
    const trigger = () => session.settings.translateTrigger || "altdblclick";
    const translateSelection = () => {
      const data = readSelection(host.contains);
      if (data) translate(data);
      return !!data;
    };
    function onMouseUp(e) {
      if (e.button !== 0 || !session.settings.quickTranslate || !session.caps.llm || blocked(e)) return;
      const data = readSelection(host.contains);
      if (data) offer(data);
    }
    function onDblClick(e) {
      if (trigger() !== "altdblclick" || !e.altKey || !session.caps.llm || blocked(e) || inEditable(e.target)) return;
      if (translateSelection()) e.preventDefault();
    }
    let down = false, tapAt = 0;
    const reset = () => {
      down = false;
      tapAt = 0;
    };
    function onKeyDown(e) {
      if (e.key !== "Control" || trigger() !== "ctrldouble") return reset();
      if (e.repeat) return;
      if (blocked(e)) return reset();
      down = true;
    }
    function onKeyUp(e) {
      if (e.key !== "Control" || !down) return;
      down = false;
      if (trigger() !== "ctrldouble" || !session.caps.llm || blocked(e) || inEditable(document.activeElement)) {
        tapAt = 0;
        return;
      }
      const prev = tapAt;
      tapAt = Date.now();
      if (prev && tapAt - prev <= DOUBLE_MS && translateSelection()) tapAt = 0;
    }
    const LISTEN = [["mouseup", onMouseUp], ["mousedown", reset], ["dblclick", onDblClick], ["keydown", onKeyDown], ["keyup", onKeyUp]];
    for (const [t, fn] of LISTEN) document.addEventListener(t, fn, true);
    return () => {
      for (const [t, fn] of LISTEN) document.removeEventListener(t, fn, true);
    };
  }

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

  // src/ui/instance.js
  var eventName = (id) => "vocab-lock-teardown-" + id;
  var retireOld = (id) => {
    document.dispatchEvent(new CustomEvent(eventName(id)));
  };
  function onRetire(id, teardown) {
    document.addEventListener(eventName(id), teardown);
    return () => document.removeEventListener(eventName(id), teardown);
  }

  // src/ui/session.js
  function createSession(client) {
    const session = {
      settings: normSettings(),
      caps: { llm: false, llmName: "AI", deepgram: false, mic: false },
      /** Tên AI đang dùng, để ghi trong thông báo */
      get aiName() {
        return session.caps.llmName || "AI";
      },
      /** Đọc lại từ kho. Trả toàn bộ trạng thái (words, pendingQuiz…) */
      async refresh() {
        const d = await client.getState();
        session.settings = d.settings;
        session.caps = d.caps;
        return d;
      },
      /** Có AI chưa; chưa có thì đọc lại kho một lần vì có thể vừa cấu hình xong */
      async hasAi() {
        if (!session.caps.llm) await session.refresh().catch(() => {
        });
        return session.caps.llm;
      }
    };
    return session;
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

  // src/ui/stage.js
  function createStage() {
    const panels = /* @__PURE__ */ new Set();
    return {
      locked: false,
      add(panel) {
        panels.add(panel);
        return panel;
      },
      clear() {
        for (const p of panels) p.close();
      },
      /** Dọn chỗ để mở hộp mới. false = đang khóa, đừng mở */
      claim() {
        this.clear();
        return !this.locked;
      },
      get busy() {
        return this.locked || [...panels].some((p) => p.isOpen);
      }
    };
  }

  // src/ui/tokens.css
  var tokens_default = '/* Token màu theo Atlassian Design System (sáng + tối) */\n:host{all:initial;\n  --text:#172B4D;--text-subtle:#44546F;--text-subtlest:#626F86;--text-disabled:#091E424F;--text-inverse:#FFFFFF;\n  --surface:#FFFFFF;--surface-sunken:#F7F8F9;--surface-overlay:#FFFFFF;--surface-hovered:#F1F2F4;\n  --input:#FFFFFF;--input-hovered:#F7F8F9;\n  --neutral:#091E420F;--neutral-hovered:#091E4224;--neutral-pressed:#091E424F;\n  --brand:#0C66E4;--brand-hovered:#0055CC;--brand-pressed:#09326C;\n  --border:#091E4224;--border-input:#8590A2;--border-focused:#388BFF;\n  --success-text:#216E4E;--success-bg:#DCFFF1;--success-bold:#1F845A;--success-icon:#22A06B;\n  --danger-text:#AE2E24;--danger-bg:#FFECEB;--danger-bold:#C9372C;--danger-icon:#C9372C;\n  --info-text:#0055CC;--info-bg:#E9F2FF;--info-icon:#1D7AFC;\n  --disc-text:#5E4DB2;--disc-bg:#F3F0FF;--disc-bg-hovered:#DFD8FD;--disc-icon:#8270DB;\n  --blanket:#091E427D;\n  --shadow-overlay:0 8px 12px #091E4226,0 0 1px #091E424F}\n@media (prefers-color-scheme:dark){:host{\n  --text:#B6C2CF;--text-subtle:#9FADBC;--text-subtlest:#8C9BAB;--text-disabled:#BFDBF847;--text-inverse:#1D2125;\n  --surface:#22272B;--surface-sunken:#161A1D;--surface-overlay:#282E33;--surface-hovered:#2C333A;\n  --input:#22272B;--input-hovered:#282E33;\n  --neutral:#A1BDD914;--neutral-hovered:#A6C5E229;--neutral-pressed:#BFDBF847;\n  --brand:#579DFF;--brand-hovered:#85B8FF;--brand-pressed:#CCE0FF;\n  --border:#A6C5E229;--border-input:#738496;--border-focused:#85B8FF;\n  --success-text:#7EE2B8;--success-bg:#164B35;--success-bold:#4BCE97;--success-icon:#2ABB7F;\n  --danger-text:#FD9891;--danger-bg:#5D1F1A;--danger-bold:#F87168;--danger-icon:#E2483D;\n  --info-text:#85B8FF;--info-bg:#09326C;--info-icon:#388BFF;\n  --disc-text:#B8ACF6;--disc-bg:#352C63;--disc-bg-hovered:#44368B;--disc-icon:#8F7EE7;\n  --blanket:#10121499;\n  --shadow-overlay:0 0 0 1px #39424A,0 8px 12px #0304045C,0 0 1px 1px #03040480}}\n*{box-sizing:border-box;font-family:"Atlassian Sans",ui-sans-serif,-apple-system,BlinkMacSystemFont,"Segoe UI",Ubuntu,system-ui,"Helvetica Neue",sans-serif;\n  -webkit-font-smoothing:antialiased}\n[hidden]{display:none!important}\n.ic{flex:none;display:block}\n';

  // src/ui/widgets.css
  var widgets_default = '/* Nút, ô nhập, thông báo, hộp nổi… dùng chung */\n.lz{display:inline-flex;align-items:center;font-size:11px;line-height:16px;font-weight:700;text-transform:uppercase;letter-spacing:.01em;\n  padding:0 4px;border-radius:3px;background:var(--neutral);color:var(--text-subtle);white-space:nowrap}\n.lz.info{background:var(--info-bg);color:var(--info-text)}\n.lz.success{background:var(--success-bg);color:var(--success-text)}\n.lz.discovery{background:var(--disc-bg);color:var(--disc-text)}\n.prompt{font-size:12px;line-height:16px;font-weight:600;color:var(--text-subtlest);text-transform:uppercase;letter-spacing:.03em;margin-bottom:8px}\n.pron{display:flex;align-items:center;justify-content:center;gap:8px;margin-top:6px;min-height:28px;flex-wrap:wrap}\n.ipa{font-family:"Segoe UI","Lucida Sans Unicode","DejaVu Sans","Arial Unicode MS",sans-serif;font-size:14px;color:var(--text-subtle)}\n.ipa:empty::before{content:attr(data-empty);font-size:12px;color:var(--text-subtlest)}\n.reading{font-size:12px;color:var(--text-subtlest)}\n.spk{width:28px;height:28px;flex:none;border:0;border-radius:50%;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;\n  background:var(--neutral);color:var(--text-subtle)}\n.spk:hover{background:var(--neutral-hovered)}\n.spk.playing{background:var(--brand);color:var(--text-inverse);animation:pulse .8s ease}\n.spk:disabled{opacity:.4;cursor:default}\n.field{margin-bottom:4px}\n.flabel{display:block;font-size:12px;line-height:16px;font-weight:600;color:var(--text-subtle);margin-bottom:4px}\n.flabel .optional{font-weight:400;color:var(--text-subtlest)}\n.tf{display:flex;align-items:center;min-height:40px;border:1px solid var(--border-input);border-radius:3px;background:var(--input);\n  transition:background .2s,border-color .2s,box-shadow .2s}\n.tf:hover{background:var(--input-hovered)}\n.tf:focus-within{background:var(--input);border-color:var(--border-focused);box-shadow:inset 0 0 0 1px var(--border-focused)}\n.tf.invalid{border-color:var(--danger-bold);box-shadow:inset 0 0 0 1px var(--danger-bold)}\n.tf input,.tf textarea{flex:1;min-width:0;border:0;outline:0;background:transparent;color:var(--text);font-size:14px;line-height:20px;padding:8px 6px 8px 8px}\n.tf textarea{resize:none;align-self:stretch;min-height:56px;max-height:160px;overflow-y:auto;font-family:inherit}\n.tf input::placeholder,.tf textarea::placeholder{color:var(--text-subtlest)}\n.tf .ibtn{margin-right:4px}\n.helper{font-size:12px;line-height:16px;color:var(--text-subtlest);margin-top:4px}\n.btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:32px;padding:0 12px;border:0;border-radius:3px;\n  font-size:14px;font-weight:500;line-height:20px;cursor:pointer;white-space:nowrap;background:var(--neutral);color:var(--text-subtle);\n  transition:background .1s}\n.btn:hover{background:var(--neutral-hovered);color:var(--text)}\n.btn:active{background:var(--neutral-pressed)}\n.btn.primary{background:var(--brand);color:var(--text-inverse)}\n.btn.primary:hover{background:var(--brand-hovered)}\n.btn.primary:active{background:var(--brand-pressed)}\n.btn.subtle{background:transparent}\n.btn.subtle:hover{background:var(--neutral)}\n.btn.discovery{background:var(--disc-bg);color:var(--disc-text)}\n.btn.discovery:hover{background:var(--disc-bg-hovered)}\n.btn:disabled{background:var(--neutral);color:var(--text-disabled);cursor:not-allowed}\n.btn:focus-visible,.ibtn:focus-visible,.spk:focus-visible,.opt:focus-visible,.mic-big:focus-visible{outline:2px solid var(--border-focused);outline-offset:2px}\n.ibtn{width:32px;height:32px;flex:none;border:0;border-radius:3px;background:transparent;color:var(--text-subtle);cursor:pointer;\n  display:inline-flex;align-items:center;justify-content:center}\n.ibtn:hover{background:var(--neutral)}\n.ibtn.rec{background:var(--danger-bg);color:var(--danger-text);animation:pulse-red 1.2s infinite}\n.ibtn:disabled{color:var(--text-disabled);cursor:default}\n.imsg{display:flex;align-items:flex-start;gap:6px;font-size:12px;line-height:16px;margin-top:6px;min-height:16px}\n.imsg:empty{display:none}\n.imsg .ic{margin-top:0}\n.imsg.error{color:var(--danger-text)}\n.imsg.success{color:var(--success-text)}\n.imsg.info{color:var(--text-subtle)}\n.imsg.ai{color:var(--disc-text)}\n.smsg{display:flex;gap:12px;padding:16px;border-radius:3px;background:var(--info-bg);margin-bottom:16px;text-align:left}\n.smsg .ic{color:var(--info-icon)}\n.smsg.success{background:var(--success-bg)}.smsg.success .ic{color:var(--success-icon)}\n.smsg.discovery{background:var(--disc-bg)}.smsg.discovery .ic{color:var(--disc-icon)}\n.smsg-title{font-weight:600;color:var(--text)}\n.smsg-desc{color:var(--text);margin-top:2px}\n.example{font-size:12px;line-height:16px;color:var(--text-subtle);font-style:italic;margin-top:8px}\n.example .vi{display:block;color:var(--text-subtlest)}\n.spin{width:14px;height:14px;flex:none;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:spin .7s linear infinite}\n/* hộp lưu từ (inline dialog) */\n.pop{position:fixed;top:16px;right:16px;width:min(360px,calc(100vw - 32px));max-height:calc(100vh - 32px);overflow:auto;pointer-events:auto;\n  background:var(--surface-overlay);color:var(--text);border-radius:8px;box-shadow:var(--shadow-overlay);font-size:14px;line-height:20px;\n  animation:drop .18s cubic-bezier(.15,1,.3,1)}\n.phead{display:flex;align-items:center;gap:8px;padding:16px 16px 4px}\n.ptitle{font-size:16px;line-height:20px;font-weight:600;margin:0}\n.phead .ibtn{margin-left:auto}\n.pbody{display:flex;flex-direction:column;gap:12px;padding:8px 16px 0}\n.pbody .pron{justify-content:flex-start;margin-top:-4px}\n.pfoot{display:flex;align-items:center;gap:8px;padding:16px}\n.pfoot .grow{margin-right:auto}\n.aipanel{border-radius:3px;background:var(--disc-bg);padding:8px 12px;font-size:12px;line-height:16px;color:var(--text);display:flex;gap:8px}\n.aipanel .ic{color:var(--disc-icon);margin-top:1px}\n.aipanel .row{margin-top:2px}\n.aipanel .lbl{color:var(--disc-text);font-weight:600}\n.twords{display:flex;flex-direction:column;gap:6px;margin-top:10px;padding-top:10px;border-top:1px solid var(--border)}\n.tword{display:flex;align-items:center;gap:6px;font-size:13px;line-height:18px;color:var(--text)}\n.tword .en{font-weight:600}\n.tword .vi{color:var(--text-subtle)}\n.tword .btn{margin-left:auto;height:24px;padding:0 8px;font-size:12px}\n.xpanel{border-radius:6px;background:var(--disc-bg);padding:12px;font-size:13px;line-height:20px;color:var(--text);margin-top:12px}\n.xpanel .xhead{display:flex;align-items:center;gap:6px;font-size:12px;line-height:16px;font-weight:700;color:var(--disc-text);\n  text-transform:uppercase;letter-spacing:.03em}\n.xpanel .xhead .ic{color:var(--disc-icon)}\n.xpanel .xsect{margin-top:8px}\n.xpanel .xlbl{font-weight:600;color:var(--disc-text);font-size:12px;line-height:16px}\n.xpanel ul{margin:2px 0 0;padding-left:18px}\n.xpanel li{margin:2px 0}\n.xpanel .xex{font-style:italic;color:var(--text-subtle);margin-top:4px}\n.xpanel .xex .vi{display:block;font-style:normal;color:var(--text-subtlest);font-size:12px}\n@keyframes fade{from{opacity:0}to{opacity:1}}\n@keyframes rise{from{transform:translateY(16px);opacity:0}to{transform:none;opacity:1}}\n@keyframes drop{from{transform:translateY(-8px);opacity:0}to{transform:none;opacity:1}}\n@keyframes shake{20%,60%{transform:translateX(-6px)}40%,80%{transform:translateX(6px)}}\n@keyframes spin{to{transform:rotate(360deg)}}\n@keyframes pulse{0%{box-shadow:0 0 0 0 rgba(12,102,228,.45)}100%{box-shadow:0 0 0 10px rgba(12,102,228,0)}}\n@keyframes pulse-red{0%{box-shadow:0 0 0 0 rgba(201,55,44,.45)}100%{box-shadow:0 0 0 12px rgba(201,55,44,0)}}\n';

  // src/entries/content.js
  var WATCHED = ["pendingQuiz", "words", "settings", "aiCaps"];
  function start() {
    const client = createChromeClient();
    retireOld(client.id);
    const { send } = client;
    const session = createSession(client);
    const stage = createStage();
    const host = createShadowHost({ css: tokens_default + widgets_default + lock_default + translate_default + ocr_default, onTop: () => stage.locked });
    const ctx = { client, send, session, stage, host, speak: createSpeak(send) };
    const lock = createLockScreen(ctx);
    const saveBox = createSaveBox(ctx);
    const save = (en, opts) => saveBox.open(en, opts);
    const bubble = createBubble(ctx, { save });
    const quickButton = createQuickButton(ctx, (d) => bubble.open(d.text, d));
    const ocr = createOcr(ctx, { save });
    const page = window.VLUI = {
      quick: (text, context, rect) => bubble.open(text, { quick: true, context, rect }),
      /** Chỉ đóng hộp dịch nhanh, không đụng hộp Chi tiết / Lưu từ đang mở */
      close() {
        if (bubble.isQuick) bubble.close();
      },
      /** '' = không mở gì; 'quick' = hộp dịch nhanh; 'more' = người dùng đang xem Chi tiết, lưu từ hoặc dịch vùng */
      get mode() {
        return saveBox.isOpen || ocr.isOpen || ocr.picker.isOpen || bubble.isOpen && !bubble.isQuick ? "more" : bubble.isOpen ? "quick" : "";
      },
      get host() {
        return host.el;
      },
      /** Phụ đề đang hiện: Alt + W mà trang không có chữ nào bôi đen thì gọi hàm này để dịch dòng phụ đề */
      caption: null
    };
    const COMMANDS = {
      openSaveBox({ text }) {
        const en = text || String(window.getSelection() || "").trim();
        saveBox.open(en, { context: selectionContext(en) });
      },
      openTranslate({ text, quick }) {
        if (quick && !text && page.caption && !String(window.getSelection() || "").trim()) page.caption();
        else bubble.open(sourceOf(text), { quick: !!quick });
      },
      startOcr: ocr.start
    };
    let syncTimer = null;
    async function sync() {
      const { pendingQuiz, words } = await session.refresh();
      if (!pendingQuiz) return lock.hide();
      const word = words.find((w) => w.id === pendingQuiz.wordId);
      if (!word) {
        lock.hide();
        send({ type: "quizSkip" });
      } else if (!lock.isDone(word.id)) lock.show(pendingQuiz, word);
    }
    const syncSoon = () => {
      clearTimeout(syncTimer);
      syncTimer = setTimeout(() => sync().catch(() => {
      }), 40);
    };
    function onKeyDown(e) {
      if (e.key !== "Escape") return;
      const open = [ocr.picker, ocr, bubble].find((p) => p.isOpen);
      if (open) open.close();
      else if (!quickButton.isOpen) document.dispatchEvent(new CustomEvent("vl-pt-esc-" + client.id));
      quickButton.close();
    }
    function onMouseDown(e) {
      if (host.hasEvent(e)) return;
      if (e.target && e.target.localName === "vl-cap") return;
      quickButton.close();
      bubble.close();
    }
    function onScroll() {
      quickButton.close();
      ocr.follow();
    }
    function onFullscreen() {
      quickButton.close();
      bubble.close();
      if (host.el && host.el.isConnected) host.mount();
    }
    const off = [
      guardPage({ isLocked: () => stage.locked, isOurs: (e) => host.el && e.composedPath().includes(host.el), onEscape: lock.focus }),
      listenTriggers({ ...ctx, saveBox }, { translate: (d) => bubble.open(d.text, d), offer: quickButton.open }),
      client.storage.watch((changes) => {
        if (WATCHED.some((k) => changes[k])) syncSoon();
      }),
      client.onMessage((m) => {
        if (!Object.hasOwn(COMMANDS, m.type)) return false;
        COMMANDS[m.type](m);
        return true;
      })
    ];
    const listen = (target, type, fn, capture) => {
      target.addEventListener(type, fn, capture);
      off.push(() => target.removeEventListener(type, fn, capture));
    };
    listen(document, "mousedown", onMouseDown, true);
    listen(document, "keydown", onKeyDown, true);
    listen(window, "scroll", onScroll, true);
    listen(document, "fullscreenchange", onFullscreen);
    let alive = true;
    function teardown() {
      if (!alive) return;
      alive = false;
      clearTimeout(syncTimer);
      stage.clear();
      lock.hide();
      for (const stop of off) stop();
      host.remove();
    }
    off.push(client.onLost(teardown), onRetire(client.id, teardown));
    whenRoot(() => {
      sync().catch(() => {
      });
      const watch = new MutationObserver(() => {
        if (stage.busy && host.el && !host.el.isConnected) host.mount();
      });
      watch.observe(document.documentElement, { childList: true });
      off.push(() => watch.disconnect());
    });
  }
  if (window.top === window) start();
})();
