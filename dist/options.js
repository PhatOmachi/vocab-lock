/* File sinh ra từ src/ bằng "npm run build" — đừng sửa trực tiếp */
(() => {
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
  var lozenge = (text, kind = "") => h("span", { class: `lz ${kind}` }, text);
  function btn(label, { kind = "", icon: name, onclick, type = "button", title } = {}) {
    return h("button", { class: `btn ${kind}`, type, title, onclick }, name ? icon(name) : null, label ? h("span", {}, label) : null);
  }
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

  // src/core/util/text.js
  var clean = (s, max = 300) => String(s == null ? "" : s).replace(/\s+/g, " ").trim().slice(0, max);
  var cleanText = (s, max = 1e3) => String(s == null ? "" : s).replace(/\r\n?/g, "\n").split("\n").map((l) => l.replace(/[ \t\f\v\u00a0]+/g, " ").trim()).join("\n").replace(/\n{3,}/g, "\n\n").trim().slice(0, max);
  var wordKey = (en) => clean(en).toLowerCase();
  var uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  var stripAccents = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D");
  function fold(s) {
    return stripAccents(String(s || "").normalize("NFC").toLowerCase()).replace(/\s+/g, " ").trim();
  }

  // src/features/options/fields.js
  var TYPING_MS = 400;
  function clampInt(v, min, max, fallback) {
    const n = parseInt(v, 10);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
  }
  var check = (sel) => ({ sel, read: (el) => el.checked, show: (el, v) => {
    el.checked = !!v;
  } });
  var choice = (sel) => ({ sel, read: (el) => el.value, show: (el, v) => {
    el.value = String(v);
  } });
  var number = (sel, min, max, fallback) => ({ ...choice(sel), read: (el) => clampInt(el.value, min, max, fallback) });
  var longText = (sel, max) => ({ ...choice(sel), autosave: true, read: (el) => cleanText(el.value, max) });
  function bindFields(state, fields) {
    let typing = null;
    const bound = Object.entries(fields).map(([key, f]) => ({ ...f, key, el: $(f.sel) }));
    for (const { key, el, read, autosave } of bound) {
      let timer = 0;
      const save = () => {
        timer = 0;
        state.save({ [key]: read(el) });
      };
      el.addEventListener("input", () => {
        typing = el;
        if (!autosave) return;
        clearTimeout(timer);
        timer = setTimeout(save, TYPING_MS);
      });
      el.addEventListener("change", () => {
        typing = null;
        if (autosave && !timer) return;
        clearTimeout(timer);
        save();
      });
    }
    return {
      fill() {
        for (const f of bound) if (f.el !== typing) f.show(f.el, state.settings[f.key]);
      }
    };
  }

  // src/ui/select.js
  var nativeValue = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value");
  var openMenu = null;
  var lastId = 0;
  document.addEventListener("mousedown", (e) => {
    if (openMenu && !openMenu.root.contains(e.target)) openMenu.close();
  }, true);
  window.addEventListener("resize", () => openMenu && openMenu.close());
  function scrollIntoMenu(menu, option) {
    const top = option.offsetTop, bottom = top + option.offsetHeight;
    if (top < menu.scrollTop) menu.scrollTop = top;
    else if (bottom > menu.scrollTop + menu.clientHeight) menu.scrollTop = bottom - menu.clientHeight;
  }
  function chevron() {
    const svg = icon("chevron", 16);
    svg.classList.add("dd-chev");
    return svg;
  }
  function optionRow(menu, it, i, selected, onPick) {
    const isSelected = it.value === selected;
    const row = h("div", {
      class: "dd-opt" + (isSelected ? " selected" : ""),
      id: `${menu.id}-o${i}`,
      "data-value": it.value,
      role: "option",
      "aria-selected": String(isSelected),
      onmousedown: (e) => e.preventDefault(),
      // giữ focus ở ô đang dùng
      onclick: () => onPick(it)
    }, h("div", { class: "dd-body" }, h("div", { class: "dd-t" }, it.label || it.value), it.desc ? h("div", { class: "dd-d" }, it.desc) : null));
    if (isSelected) {
      const tick = icon("check", 16);
      tick.classList.add("dd-check");
      row.append(tick);
    }
    return row;
  }
  function createMenu(root, focusEl) {
    const menu = h("div", { class: "dd-menu", role: "listbox", id: `dd-menu-${++lastId}`, hidden: true });
    focusEl.setAttribute("aria-controls", menu.id);
    root.append(menu);
    let rows = [], items = [], active = -1;
    function place() {
      menu.classList.remove("up");
      const r = root.getBoundingClientRect(), below = window.innerHeight - r.bottom;
      if (below < Math.min(menu.scrollHeight, 300) + 12 && r.top > below) menu.classList.add("up");
    }
    const ctl = {
      root,
      get isOpen() {
        return !menu.hidden;
      },
      get count() {
        return rows.length;
      },
      /** Mục đang tô sáng */
      get current() {
        return items[active];
      },
      show(list, selected, onPick, emptyText) {
        if (openMenu && openMenu !== ctl) openMenu.close();
        items = list;
        rows = items.map((it, i) => optionRow(menu, it, i, selected, (picked) => {
          ctl.close();
          onPick(picked);
        }));
        menu.replaceChildren(...rows.length ? rows : [h("div", { class: "dd-empty" }, emptyText || "Không có lựa chọn nào")]);
        menu.hidden = false;
        root.classList.add("open");
        focusEl.setAttribute("aria-expanded", "true");
        place();
        openMenu = ctl;
        const at = items.findIndex((x) => x.value === selected);
        ctl.setActive(Math.max(0, at), at >= 0);
      },
      close() {
        menu.hidden = true;
        root.classList.remove("open");
        focusEl.setAttribute("aria-expanded", "false");
        focusEl.removeAttribute("aria-activedescendant");
        if (openMenu === ctl) openMenu = null;
      },
      setActive(i, scroll = true) {
        active = i;
        rows.forEach((row, j) => row.classList.toggle("active", j === i));
        if (!rows[i]) return;
        focusEl.setAttribute("aria-activedescendant", rows[i].id);
        if (scroll) scrollIntoMenu(menu, rows[i]);
      },
      move(step) {
        if (rows.length) ctl.setActive((active + step + rows.length) % rows.length);
      }
    };
    menu.addEventListener("mousemove", (e) => {
      const i = rows.indexOf(e.target.closest(".dd-opt"));
      if (i >= 0 && i !== active) ctl.setActive(i, false);
    });
    return ctl;
  }
  function enhanceSelect(select) {
    const root = select.closest(".tf");
    root.classList.add("dd", "dd-select");
    select.classList.add("dd-native");
    select.tabIndex = -1;
    select.setAttribute("aria-hidden", "true");
    const label = h("span", { class: "dd-value" });
    const button = h("button", { type: "button", class: "dd-trigger", id: `${select.id}-dd`, "aria-haspopup": "listbox", "aria-expanded": "false" }, label, chevron());
    root.append(button);
    const title = document.querySelector(`label[for="${select.id}"]`);
    if (title) title.htmlFor = button.id;
    const menu = createMenu(root, button);
    const refresh = () => {
      const o = select.options[select.selectedIndex];
      label.textContent = o ? o.textContent : "";
      label.classList.toggle("placeholder", !o);
    };
    Object.defineProperty(select, "value", {
      configurable: true,
      get() {
        return nativeValue.get.call(this);
      },
      set(v) {
        nativeValue.set.call(this, v);
        refresh();
      }
    });
    new MutationObserver(refresh).observe(select, { childList: true, subtree: true, characterData: true });
    select.addEventListener("change", refresh);
    function pick(it) {
      button.focus();
      if (it.value === select.value) return;
      select.value = it.value;
      select.dispatchEvent(new Event("change", { bubbles: true }));
    }
    const open = () => menu.show([...select.options].map((o) => ({ value: o.value, label: o.textContent, desc: o.dataset.desc || "" })), select.value, pick);
    function pickCurrent() {
      const it = menu.current;
      menu.close();
      if (it) pick(it);
    }
    const openKeys = { ArrowDown: open, ArrowUp: open, Enter: open, " ": open };
    const menuKeys = {
      ArrowDown: () => menu.move(1),
      ArrowUp: () => menu.move(-1),
      Home: () => menu.setActive(0),
      End: () => menu.setActive(menu.count - 1),
      Enter: pickCurrent,
      " ": pickCurrent,
      Escape: menu.close
    };
    button.addEventListener("click", () => menu.isOpen ? menu.close() : open());
    button.addEventListener("keydown", (e) => {
      if (e.key === "Tab") {
        menu.close();
        return;
      }
      const act = (menu.isOpen ? menuKeys : openKeys)[e.key];
      if (!act) return;
      e.preventDefault();
      act();
    });
    refresh();
  }
  function combobox(input, { getItems, emptyText, noneText = "Không có model nào khớp" }) {
    const root = input.closest(".tf");
    root.classList.add("dd", "dd-combo");
    input.removeAttribute("list");
    input.setAttribute("role", "combobox");
    input.setAttribute("aria-autocomplete", "list");
    input.setAttribute("aria-expanded", "false");
    const toggle = h("button", { type: "button", class: "ibtn dd-toggle", tabindex: "-1", title: "Hiện danh sách", "aria-label": "Hiện danh sách" }, chevron());
    root.append(toggle);
    const menu = createMenu(root, input);
    let picking = false;
    function pick(it) {
      picking = true;
      input.value = it.value;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
      input.focus();
      picking = false;
    }
    function open(all) {
      const list = getItems();
      const q = all ? "" : input.value.trim().toLowerCase();
      const shown = q ? list.filter((it) => it.value.toLowerCase().includes(q) || (it.label || "").toLowerCase().includes(q)) : list;
      if (!all && !shown.length) {
        menu.close();
        return;
      }
      menu.show(shown, input.value.trim(), pick, list.length ? noneText : emptyText);
    }
    input.addEventListener("input", () => {
      if (!picking && document.activeElement === input) open(false);
    });
    toggle.addEventListener("mousedown", (e) => e.preventDefault());
    toggle.addEventListener("click", () => {
      if (menu.isOpen) {
        menu.close();
        return;
      }
      input.focus();
      open(true);
    });
    input.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        if (menu.isOpen) menu.move(e.key === "ArrowDown" ? 1 : -1);
        else open(true);
      } else if (e.key === "Tab") menu.close();
      else if (menu.isOpen && (e.key === "Escape" || e.key === "Enter" && menu.current)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        const it = menu.current;
        menu.close();
        if (e.key === "Enter") pick(it);
      }
    });
    return { open };
  }

  // src/features/options/parts.js
  var FLAG_ICONS = { error: "error", info: "info", success: "success" };
  function createFlags(box) {
    return (kind, title, desc) => {
      const f = h(
        "div",
        { class: `flag ${kind}`, role: "status" },
        icon(FLAG_ICONS[kind], 20),
        h("div", {}, h("div", { class: "t" }, title), desc ? h("div", { class: "d" }, desc) : null)
      );
      box.append(f);
      while (box.children.length > 3) box.firstChild.remove();
      setTimeout(() => f.remove(), 4e3);
    };
  }
  var STATUS = { ok: ["Đã kết nối", "success"], none: ["Chưa cấu hình", ""], err: ["Lỗi", "danger"], busy: ["Đang kiểm tra", "info"] };
  function setStatus(sel, state, text) {
    const [label, kind] = STATUS[state];
    $(sel).textContent = text || label;
    $(sel).className = `lz ${kind}`;
  }
  function setupSelect(sel, items = []) {
    $(sel).append(...items.map((it) => h("option", { value: it.value, "data-desc": it.desc || "" }, it.label)));
    enhanceSelect($(sel));
  }
  function onBusyClick(sel, run) {
    const button = $(sel);
    button.addEventListener("click", async () => {
      button.disabled = true;
      try {
        await run();
      } finally {
        button.disabled = false;
      }
    });
  }
  var seconds = (ms) => (ms / 1e3).toLocaleString("vi-VN", { maximumFractionDigits: 1 });

  // src/features/options/key-form.js
  function createKeyForm({ state, send, flag }, { prefix, command, keyLabel, extra, checking, done, onSaved }) {
    const key = $(`#${prefix}Key`), saveBtn = $(`#${prefix}Save`), status = `#${prefix}Status`;
    const say = (...args) => setMsg($(`#${prefix}Msg`), ...args);
    const clearBtn = h("button", { id: `${prefix}Clear`, class: "btn subtle", type: "button", hidden: true, onclick: async () => {
      if (!confirm("Xóa key này khỏi máy?")) return;
      await send({ type: command, key: "" });
      flag("success", "Đã xóa key");
      say("", "");
      state.loadConfig();
    } }, "Xóa key");
    saveBtn.after(clearBtn);
    async function save() {
      const typed = key.value.trim();
      setStatus(status, "busy");
      say("info", checking, { loading: true });
      saveBtn.disabled = true;
      const r = await send({ type: command, ...typed ? { key: typed } : {}, ...extra() });
      saveBtn.disabled = false;
      if (!r || !r.ok) {
        setStatus(status, "err");
        say("error", r && r.error || "Không kiểm tra được key.");
      } else if (r.cleared) {
        setStatus(status, "none");
        say("error", "Nhập API key trước đã.");
      } else {
        setStatus(status, "ok");
        say("success", done);
        onSaved();
        state.loadConfig();
      }
    }
    saveBtn.addEventListener("click", save);
    return {
      save,
      key,
      fill(c) {
        setStatus(status, c.set ? "ok" : "none");
        key.value = "";
        key.placeholder = c.set ? `Đã lưu: ${c.masked} — nhập key mới để thay` : keyLabel;
        clearBtn.hidden = !c.set;
      }
    };
  }

  // src/core/ai/formats/model-list.js
  function parseModels(data) {
    const arr = Array.isArray(data) ? data : data.data || data.models || [];
    return arr.map((m) => ({ id: m.id || m.name || m.model, label: m.display_name || m.name || m.id })).filter((m) => m.id && !/embed|whisper|tts|dall-e|moderation|transcri|realtime|image|rerank|decision/i.test(m.id));
  }

  // src/core/ai/formats/anthropic.js
  var invalid = (r) => r.res.status === 400 || r.res.status === 422;
  var anthropic = {
    label: "Anthropic (/messages)",
    authHeaders: (c) => ({ "x-api-key": c.apiKey, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" }),
    modelsPath: "/models",
    parseModels,
    noThink: () => ({}),
    path: () => "/messages",
    body({ c, system, prompt, images, stream, minimal, maxTokens }) {
      const content = images.length ? [...images.map((im) => ({ type: "image", source: { type: "base64", media_type: im.mime, data: im.data } })), { type: "text", text: prompt }] : prompt;
      const b = { model: c.model, max_tokens: maxTokens || 1024, system };
      if (!minimal) b.temperature = 0.3;
      b.messages = [{ role: "user", content }];
      if (stream) b.stream = true;
      return b;
    },
    rejects: { stream: invalid, think: () => false, params: (r) => r.res.status === 400 && /temperature/i.test(r.text) }
  };

  // src/core/ai/formats/gemini.js
  var badKey = (r) => /api[ _-]?key/i.test(r.text);
  var invalid2 = (r) => r.res.status === 400 && !badKey(r);
  var gemini = {
    label: "Google Gemini (generateContent)",
    authHeaders: (c) => c.apiKey ? { "x-goog-api-key": c.apiKey } : {},
    modelsPath: "/models?pageSize=200",
    parseModels: (data) => (data.models || []).filter((m) => (m.supportedGenerationMethods || []).includes("generateContent")).filter((m) => !/embed|tts|image|live|audio|robotics|aqa|vision/i.test(m.name)).map((m) => ({ id: m.name.replace(/^models\//, ""), label: m.displayName || m.name })),
    defaultModel: pickDefaultModel,
    noThink(c) {
      const model = c.model || "";
      if (/gemini-3/i.test(model)) return { thinkingConfig: { thinkingLevel: "low" } };
      return { thinkingConfig: { thinkingBudget: /pro/i.test(model) ? 128 : 0 } };
    },
    path: (c, stream) => `/models/${encodeURIComponent(c.model)}:${stream ? "streamGenerateContent?alt=sse" : "generateContent"}`,
    body({ system, prompt, images, think, minimal, noJson }) {
      const pictures = images.map((im) => ({ inline_data: { mime_type: im.mime, data: im.data } }));
      if (minimal) return { contents: [{ role: "user", parts: [...pictures, { text: `${system}

${prompt}` }] }] };
      return {
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [...pictures, { text: prompt }] }],
        generationConfig: { ...noJson ? {} : { responseMimeType: "application/json" }, temperature: 0.3, ...think }
      };
    },
    rejects: { stream: (r) => (r.res.status === 400 || r.res.status === 422) && !badKey(r), think: invalid2, params: invalid2 }
  };
  function pickDefaultModel(models) {
    const ver = (n) => {
      const m = n.match(/(\d+(?:\.\d+)?)/);
      return m ? parseFloat(m[1]) : 0;
    };
    const score = (m) => {
      const n = m.id.toLowerCase();
      let s = ver(n) * 10;
      if (/flash/.test(n)) s += 5;
      if (/lite/.test(n)) s -= 3;
      if (/preview|exp/.test(n)) s -= 1;
      if (/pro/.test(n)) s -= 4;
      return s;
    };
    const sorted = [...models].sort((a, b) => score(b) - score(a));
    return sorted[0] ? sorted[0].id : "";
  }

  // src/core/ai/presets.js
  var LLM_PRESETS = {
    gemini: { label: "Google Gemini", format: "gemini", baseUrl: "https://generativelanguage.googleapis.com/v1beta", keyUrl: "https://aistudio.google.com/apikey", keyHint: "AIza…" },
    openai: { label: "OpenAI", format: "openai", baseUrl: "https://api.openai.com/v1", keyUrl: "https://platform.openai.com/api-keys", keyHint: "sk-…" },
    anthropic: { label: "Anthropic Claude", format: "anthropic", baseUrl: "https://api.anthropic.com/v1", keyUrl: "https://console.anthropic.com/settings/keys", keyHint: "sk-ant-…" },
    openrouter: { label: "OpenRouter", format: "openai", baseUrl: "https://openrouter.ai/api/v1", keyUrl: "https://openrouter.ai/keys", keyHint: "sk-or-…" },
    groq: { label: "Groq", format: "openai", baseUrl: "https://api.groq.com/openai/v1", keyUrl: "https://console.groq.com/keys", keyHint: "gsk_…" },
    deepseek: { label: "DeepSeek", format: "openai", baseUrl: "https://api.deepseek.com/v1", keyUrl: "https://platform.deepseek.com/api_keys", keyHint: "sk-…" },
    opencode: { label: "OpenCode Go", format: "openai", baseUrl: "https://opencode.ai/inference/go/openai/v1", keyUrl: "https://opencode.ai/console", keyHint: "oc_…", model: "deepseek-v4.1-flash" },
    ollama: { label: "Ollama (chạy trên máy)", format: "openai", baseUrl: "http://localhost:11434/v1", noKey: true },
    lmstudio: { label: "LM Studio (chạy trên máy)", format: "openai", baseUrl: "http://localhost:1234/v1", noKey: true },
    custom: { label: "Tuỳ chỉnh (tự nhập URL)", format: "openai", baseUrl: "" }
  };
  var GEMINI_VOICES = Object.entries({
    Zephyr: 0,
    Puck: 1,
    Charon: 1,
    Kore: 0,
    Fenrir: 1,
    Leda: 0,
    Orus: 1,
    Aoede: 0,
    Callirrhoe: 0,
    Autonoe: 0,
    Enceladus: 1,
    Iapetus: 1,
    Umbriel: 1,
    Algieba: 1,
    Despina: 0,
    Erinome: 0,
    Algenib: 1,
    Rasalgethi: 1,
    Laomedeia: 0,
    Achernar: 0,
    Alnilam: 1,
    Schedar: 1,
    Gacrux: 0,
    Pulcherrima: 0,
    Achird: 1,
    Zubenelgenubi: 1,
    Vindemiatrix: 0,
    Sadachbia: 1,
    Sadaltager: 1,
    Sulafat: 0
  }).map(([id, male]) => ({ id, male: !!male }));
  var isOpencode = (c) => {
    try {
      return /(^|\.)opencode\.ai$/i.test(new URL(c.baseUrl).hostname);
    } catch (e) {
      return false;
    }
  };

  // src/core/ai/formats/openai.js
  var invalid3 = (r) => r.res.status === 400 || r.res.status === 422;
  function noThink(c) {
    const model = c.model || "";
    let host = "";
    try {
      host = new URL(c.baseUrl).hostname.toLowerCase();
    } catch (e) {
      return {};
    }
    if (host === "api.openai.com") {
      if (!/^(o\d|gpt-5)/i.test(model)) return {};
      return { reasoning_effort: /^gpt-5/i.test(model) ? "minimal" : "low" };
    }
    if (host === "openrouter.ai") return { reasoning: { effort: "low" } };
    if (host === "api.deepseek.com") return { thinking: { type: "disabled" } };
    if (isOpencode(c) && /deepseek/i.test(model)) return { thinking: { type: "disabled" } };
    if (host === "api.groq.com") {
      if (!/qwen|gpt-oss|deepseek/i.test(model)) return {};
      return { reasoning_effort: /gpt-oss/i.test(model) ? "low" : "none" };
    }
    return { reasoning_effort: "low" };
  }
  var openai = {
    label: "OpenAI-compatible (/chat/completions)",
    authHeaders: (c) => c.apiKey ? { Authorization: "Bearer " + c.apiKey } : {},
    modelsPath: "/models",
    parseModels,
    noThink,
    path: () => "/chat/completions",
    body({ c, system, prompt, images, stream, think, minimal, noJson, maxTokens }) {
      const content = images.length ? [...images.map((im) => ({ type: "image_url", image_url: { url: `data:${im.mime};base64,${im.data}` } })), { type: "text", text: prompt }] : prompt;
      const b = { model: c.model, messages: [{ role: "system", content: system }, { role: "user", content }], stream };
      if (minimal) return b;
      b.temperature = 0.3;
      if (!noJson) b.response_format = { type: "json_object" };
      if (maxTokens) b.max_tokens = maxTokens;
      return { ...b, ...think };
    },
    rejects: { stream: invalid3, think: invalid3, params: invalid3 }
  };

  // src/core/ai/formats/index.js
  var FORMATS = { openai, gemini, anthropic };
  var LLM_FORMATS = Object.fromEntries(Object.entries(FORMATS).map(([id, f]) => [id, f.label]));

  // src/core/ai/config.js
  function normBase(u) {
    u = String(u || "").trim().replace(/\/+$/, "");
    return /^https?:\/\/\S+$/i.test(u) ? u : "";
  }
  function needsKey(c) {
    const p = LLM_PRESETS[c.preset];
    if (p && p.noKey && c.baseUrl === p.baseUrl) return false;
    try {
      const host = new URL(c.baseUrl).hostname;
      return !/^(localhost|127\.\d+\.\d+\.\d+|0\.0\.0\.0|\[::1\]|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)$|\.local$/.test(host);
    } catch (e) {
      return true;
    }
  }
  function normTts(c) {
    c = c || {};
    return {
      baseUrl: normBase(String(c.baseUrl || "").trim().replace(/[?#].*$/, "").replace(/\/+$/, "").replace(/\/audio\/speech$/i, "")),
      apiKey: clean(c.apiKey, 400),
      model: clean(c.model, 200).replace(/\/+$/, ""),
      voice: clean(c.voice, 120),
      rev: Number(c.rev) || 0
    };
  }
  function normStt(c) {
    c = c || {};
    return {
      baseUrl: normBase(String(c.baseUrl || "").trim().replace(/[?#].*$/, "").replace(/\/+$/, "").replace(/\/audio\/transcriptions$/i, "")),
      apiKey: clean(c.apiKey, 400),
      model: clean(c.model, 200)
    };
  }

  // src/features/options/llm-form.js
  var FORMAT_INFO = {
    openai: ["OpenAI-compatible", "/chat/completions — OpenAI, OpenRouter, Groq, DeepSeek, 9router, Ollama, LM Studio…"],
    gemini: ["Google Gemini", "/models/…:generateContent — API gốc của Google AI Studio"],
    anthropic: ["Anthropic", "/messages — API gốc của Claude"]
  };
  var PRESET_OPTIONS = Object.entries(LLM_PRESETS).map(([value, p]) => ({ value, label: p.label, desc: p.baseUrl ? p.baseUrl.replace(/^https?:\/\//, "") : "Tự nhập Base URL bất kỳ" }));
  var FORMAT_OPTIONS = Object.keys(LLM_FORMATS).map((value) => {
    const [label, desc] = FORMAT_INFO[value] || [LLM_FORMATS[value]];
    return { value, label, desc };
  });
  var OLLAMA_HELP = "Ollama chặn extension theo mặc định: đặt biến môi trường OLLAMA_ORIGINS=chrome-extension://* rồi khởi động lại Ollama.";
  var BASE_HELP = "Địa chỉ gốc của API (phần trước /chat/completions, /models…). Dùng được cả proxy riêng hoặc máy chủ chạy trên máy.";
  function createLlmForm({ state, send, flag }, { slot, ids, onSaved, clear }) {
    const f = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, $("#" + id)]));
    const status = "#" + ids.status;
    const say = (...args) => setMsg(f.msg, ...args);
    let models = [];
    setupSelect("#" + ids.preset, PRESET_OPTIONS);
    setupSelect("#" + ids.format, FORMAT_OPTIONS);
    const modelBox = combobox(f.model, {
      getItems: () => models.map((m) => ({ value: m.id, label: m.id, desc: m.label && m.label !== m.id ? m.label : "" })),
      emptyText: "Chưa có danh sách — bấm “Tải danh sách” để lấy các model đang có."
    });
    const own = () => slot === "dub" ? state.config.dub : state.config.llm;
    const savedAt = (base, test = () => true) => [own(), state.config.llm].find((c) => c.baseUrl && c.baseUrl === normBase(base) && test(c));
    const values = () => ({ slot, preset: f.preset.value, format: f.format.value, baseUrl: f.base.value.trim(), key: f.key.value.trim(), model: f.model.value.trim() });
    function help() {
      const preset = f.preset.value, p = LLM_PRESETS[preset] || LLM_PRESETS.custom;
      const kept = savedAt(f.base.value, (c) => c.hasKey), optional = p.noKey || !needsKey({ preset, baseUrl: f.base.value.trim() });
      f.key.placeholder = !kept ? p.keyHint || "API key" : kept === own() ? `Đã lưu: ${kept.masked} — để trống để giữ key cũ` : `Để trống để dùng key của AI chính (${kept.masked})`;
      f.keyOpt.textContent = optional ? "(không bắt buộc)" : "";
      f.keyHelp.replaceChildren(...p.keyUrl ? ["Lấy key tại ", h("a", { href: p.keyUrl, target: "_blank", rel: "noopener" }, p.keyUrl.replace(/^https:\/\//, "")), "."] : [optional ? "Máy chủ chạy trên máy thường không cần key." : "Key do nhà cung cấp của bạn cấp. Để trống nếu máy chủ không yêu cầu."]);
      f.baseHelp.textContent = preset === "ollama" ? OLLAMA_HELP : BASE_HELP;
    }
    function fill() {
      const c = own(), set = !!c.baseUrl, preset = set ? c.preset : "gemini", p = LLM_PRESETS[preset] || LLM_PRESETS.custom;
      f.preset.value = preset;
      f.format.value = set ? c.format : p.format;
      f.base.value = set ? c.baseUrl : p.baseUrl;
      f.model.value = c.model || "";
      f.key.value = "";
      f.clear.hidden = !set;
      help();
    }
    f.preset.addEventListener("change", () => {
      const p = LLM_PRESETS[f.preset.value], custom = f.preset.value === "custom";
      f.format.value = p.format;
      f.base.value = p.baseUrl;
      const old = savedAt(p.baseUrl);
      f.model.value = old ? old.model : p.model || "";
      models = [];
      say("", "");
      help();
      if (custom) f.base.focus();
    });
    f.base.addEventListener("input", help);
    f.format.addEventListener("change", help);
    onBusyClick("#" + ids.list, async () => {
      say("info", "Đang tải danh sách model…", { loading: true });
      const r = await send({ type: "listLlmModels", ...values() });
      if (!r || !r.ok) {
        say("error", r && r.error || "Không tải được danh sách model.");
        return;
      }
      models = r.models;
      if (!f.model.value && r.suggested) f.model.value = r.suggested;
      say("success", models.length ? `Có ${models.length} model — chọn trong danh sách, hoặc gõ để lọc.` : "Máy chủ không trả về model nào — gõ tên model bằng tay.");
      f.model.focus();
      if (models.length) modelBox.open(true);
    });
    async function save() {
      setStatus(status, "busy");
      say("info", "Đang gọi thử mô hình AI…", { loading: true });
      const r = await send({ type: "saveLlm", ...values() });
      if (r && r.models) models = r.models;
      if (r && r.ok) {
        flag("success", `Đã kết nối ${r.name}`, r.model);
        await state.loadConfig();
        say("success", onSaved(r));
        return;
      }
      const needModel = !!r && r.code === "need-model";
      setStatus(status, needModel ? "none" : "err");
      say("error", r && r.error || "Không kết nối được.");
      if (needModel) f.model.focus();
    }
    onBusyClick("#" + ids.save, save);
    f.model.addEventListener("keydown", (e) => {
      if (e.key === "Enter") f.save.click();
    });
    f.clear.addEventListener("click", async () => {
      if (!confirm(clear.ask)) return;
      await send({ type: "clearLlm", slot });
      say("", "");
      flag("success", ...clear.flag);
      state.loadConfig();
    });
    return { fill };
  }

  // src/features/options/mic.js
  var VIEW = {
    granted: ["Đã cấp quyền — extension có thể thu âm khi bạn bấm nút micro.", "Đã cấp quyền"],
    denied: ["Micro đang bị chặn. Bấm biểu tượng ổ khóa trên thanh địa chỉ của trang này → cho phép Micro, rồi tải lại trang.", "Thử lại"],
    prompt: ["Cần cấp một lần để extension thu âm khi bạn luyện nói.", "Cấp quyền micro"]
  };
  function createMic({ state, send, flag }) {
    function render(permission) {
      const [desc, label] = VIEW[permission];
      $("#micDesc").textContent = desc;
      $("#micBtn").lastChild.textContent = label;
      $("#micBtn").disabled = permission === "granted";
    }
    async function check2() {
      try {
        const p = await navigator.permissions.query({ name: "microphone" });
        const granted = p.state === "granted";
        render(p.state);
        if (granted !== !!state.caps.mic) await send({ type: "setMic", granted });
        p.onchange = check2;
      } catch (e) {
        render(state.caps.mic ? "granted" : "prompt");
      }
    }
    $("#micBtn").addEventListener("click", async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        for (const t of stream.getTracks()) t.stop();
        await send({ type: "setMic", granted: true });
        render("granted");
        flag("success", "Đã cấp quyền micro");
      } catch (e) {
        await send({ type: "setMic", granted: false });
        render("denied");
        flag("error", "Chưa cấp được quyền micro", String(e.message || e));
      }
    });
    return { check: check2 };
  }

  // src/features/options/ai.js
  function createAi(ctx) {
    const { state, send, flag } = ctx;
    const llm = createLlmForm(ctx, {
      slot: "main",
      ids: {
        preset: "lPreset",
        format: "lFormat",
        base: "lBase",
        baseHelp: "lBaseHelp",
        key: "gKey",
        keyOpt: "lKeyOpt",
        keyHelp: "lKeyHelp",
        model: "lModel",
        list: "lList",
        msg: "gMsg",
        save: "gSave",
        clear: "gClear",
        status: "gStatus"
      },
      onSaved: (r) => `Kết nối thành công — đang dùng ${r.name} · ${r.model}.`,
      clear: { ask: "Xóa cấu hình mô hình AI (kể cả API key) khỏi máy?", flag: ["Đã xóa cấu hình AI", "Extension quay về chế độ miễn phí."] }
    });
    const fields = bindFields(state, {
      aiAutoFill: check("#sAiFill"),
      aiGrade: check("#sAiGrade"),
      aiNoThink: check("#sNoThink"),
      voiceAnswer: check("#sVoice"),
      deepgramVoice: choice("#dgVoice")
    });
    setupSelect("#dModel");
    const deepgram = createKeyForm(ctx, {
      prefix: "d",
      command: "saveDeepgram",
      keyLabel: "Deepgram API key",
      extra: () => ({ model: $("#dModel").value }),
      checking: "Đang kiểm tra key với Deepgram…",
      done: "Kết nối thành công.",
      onSaved: () => flag("success", "Đã kết nối Deepgram", state.caps.mic ? "" : "Bấm “Cấp quyền micro” để dùng được tính năng nói.")
    });
    $("#dModel").addEventListener("change", () => {
      if (state.config.deepgram.set) deepgram.save();
    });
    const microsoft = createKeyForm(ctx, {
      prefix: "m",
      command: "saveMsTranslator",
      keyLabel: "Azure Translator key",
      extra: () => ({ region: $("#mRegion").value.trim() }),
      checking: "Đang dịch thử với Microsoft Translator…",
      done: "Kết nối thành công — Alt + W sẽ dịch bằng Microsoft Translator.",
      onSaved: () => flag("success", "Đã kết nối Microsoft Translator")
    });
    microsoft.key.addEventListener("keydown", (e) => {
      if (e.key === "Enter") microsoft.save();
    });
    onBusyClick("#dgTry", async () => {
      const say = (...args) => setMsg($("#dgMsg"), ...args);
      say("info", "Đang phát…", { loading: true });
      const r = await send({ type: "speakSentence", en: "This is how this voice sounds.", slow: false });
      if (!r || !r.ok) say("error", "Không phát được âm thanh.");
      else say("success", r.via === "deepgram" ? "Đang đọc bằng Deepgram Aura." : "Đang đọc bằng giọng của trình duyệt (chưa có key Deepgram hoặc Deepgram lỗi).");
    });
    for (const b of $$("[data-reveal]")) {
      b.addEventListener("click", () => {
        const input = $("#" + b.dataset.reveal);
        input.type = input.type === "password" ? "text" : "password";
      });
    }
    return {
      onReady: createMic(ctx).check,
      onSettings: fields.fill,
      onData() {
        const on = state.caps.llm || state.caps.deepgram;
        $("#navAiLz").textContent = on ? "Đang bật" : "Tuỳ chọn";
        $("#navAiLz").className = `lz ${on ? "success" : "discovery"}`;
      },
      onConfig() {
        const c = state.config;
        llm.fill();
        setStatus("#gStatus", c.llm.ready ? "ok" : "none", c.llm.ready && `Đã kết nối · ${c.llm.name}`);
        deepgram.fill(c.deepgram);
        $("#dModel").value = c.deepgram.model || "nova-3";
        microsoft.fill(c.ms);
        $("#mRegion").value = c.ms.region || "";
      }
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
  var DEFAULT_TRANSLATE_TEMPLATE = `Nghĩa trong ngữ cảnh: <nghĩa đúng với câu đang đọc>
Giải thích: <1–2 câu giải thích dễ hiểu>
Cách dùng: <cụm từ hay đi kèm hoặc lưu ý khi dùng>
Từ gần nghĩa: <2–3 từ tiếng Anh, kèm nghĩa ngắn>`;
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

  // src/core/words/word.js
  var EXTRA_FIELDS = ["pos", "example", "exampleVi", "reading", "ipaAI", "ipaCustom", "context"];
  function newWord(w) {
    const now = Date.now();
    const o = {
      id: uid(),
      en: clean(w.en, 120),
      vi: clean(w.vi),
      note: cleanText(w.note),
      learned: false,
      correct: 0,
      wrong: 0,
      streak: 0,
      lastAsked: 0,
      createdAt: now,
      updatedAt: now
    };
    for (const f of EXTRA_FIELDS) o[f] = clean(w[f], f === "context" ? 400 : 300);
    return o;
  }
  function restoreWord(w) {
    if (!w || typeof w !== "object") return null;
    const en = clean(w.en, 120), vi = clean(w.vi);
    if (!en || !vi) return null;
    const count = (v) => Number.isFinite(+v) && +v >= 0 ? Math.floor(+v) : 0;
    const base = newWord({ ...w, en, vi });
    return {
      ...base,
      id: typeof w.id === "string" && w.id ? w.id : base.id,
      learned: !!w.learned,
      correct: count(w.correct),
      wrong: count(w.wrong),
      streak: count(w.streak),
      lastAsked: count(w.lastAsked),
      createdAt: count(w.createdAt) || base.createdAt,
      updatedAt: count(w.updatedAt) || base.updatedAt
    };
  }
  var isIncomplete = (w) => !w.pos || !w.reading || !w.example;
  function fillBlanks(w, hint) {
    const put = (k, max = 300) => {
      if (!w[k] && hint[k]) w[k] = clean(hint[k], max);
    };
    put("vi");
    put("pos", 20);
    put("reading");
    if (!w.example && hint.example) {
      put("example");
      put("exampleVi");
    }
    if (!w.ipaCustom) put("ipaAI");
    return w;
  }

  // src/core/words/backup.js
  var createBackup = (words, settings) => JSON.stringify({
    app: "vocab-lock",
    version: 2,
    exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
    words,
    settings: normSettings(settings)
  }, null, 2);
  var looksLikeJson = (name, text) => /\.json$/i.test(name) || /^\s*[[{]/.test(text.replace(/^\ufeff/, ""));
  function readBackup(text) {
    let data;
    try {
      data = JSON.parse(text);
    } catch (e) {
      return { error: "File không phải JSON." };
    }
    const raw = Array.isArray(data) ? data : data && data.words;
    if (!Array.isArray(raw)) return { error: "Không tìm thấy danh sách từ trong file." };
    return { words: raw.map(restoreWord).filter(Boolean), settings: data.settings && typeof data.settings === "object" ? data.settings : null };
  }

  // src/core/words/table.js
  var TABLE_COLS = ["en", "vi", "pos", "ipaCustom", "reading", "example", "exampleVi", "note"];
  var COL_LABELS = {
    en: "Từ",
    vi: "Nghĩa",
    pos: "Loại từ",
    ipaCustom: "Phiên âm",
    reading: "Cách đọc",
    example: "Câu ví dụ",
    exampleVi: "Dịch câu ví dụ",
    note: "Ghi chú"
  };
  var HEADER_ALIASES = {
    en: ["tu", "tu tieng anh", "tu vung", "word", "en", "english", "tieng anh", "term"],
    vi: ["nghia", "nghia tieng viet", "meaning", "vi", "tieng viet", "definition"],
    pos: ["loai tu", "tu loai", "pos", "type", "part of speech"],
    ipaCustom: ["phien am", "ipa", "pronunciation"],
    reading: ["cach doc", "doc", "reading"],
    example: ["vi du", "cau vi du", "example", "example sentence"],
    exampleVi: ["dich vi du", "dich cau vi du", "example vi", "translation", "dich"],
    note: ["ghi chu", "note", "notes"]
  };
  function headerMap(cells) {
    const map = {};
    cells.forEach((c, i) => {
      const f = fold(c).replace(/[_*:]/g, " ").replace(/\s+/g, " ").trim();
      for (const [k, al] of Object.entries(HEADER_ALIASES)) {
        if (al.includes(f) && !(k in map)) {
          map[k] = i;
          break;
        }
      }
    });
    return Object.keys(map).length >= 2 && "en" in map ? map : null;
  }
  function parseDelimited(text, delim) {
    const rows = [];
    let row = [], cell = "", quoted = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (quoted) {
        if (ch === '"') {
          if (text[i + 1] === '"') {
            cell += '"';
            i++;
          } else quoted = false;
        } else cell += ch;
        continue;
      }
      if (ch === '"' && cell.trim() === "") {
        quoted = true;
        cell = "";
        continue;
      }
      if (ch === delim) {
        row.push(cell);
        cell = "";
        continue;
      }
      if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && text[i + 1] === "\n") i++;
        row.push(cell);
        rows.push(row);
        row = [];
        cell = "";
        continue;
      }
      cell += ch;
    }
    if (cell !== "" || row.length) {
      row.push(cell);
      rows.push(row);
    }
    return rows;
  }
  function parseWordTable(text, opts = {}) {
    text = String(text || "").replace(/^﻿/, "");
    const firstLine = text.split(/\r?\n/).find((l) => l.trim()) || "";
    let delim = null;
    if (/\t/.test(firstLine) || !opts.csv && /\t/.test(text)) delim = "	";
    else if (opts.csv) delim = firstLine.split(";").length > firstLine.split(",").length ? ";" : ",";
    else if (/\|/.test(text)) delim = "|";
    const rows = delim ? parseDelimited(text, delim) : text.split(/\r?\n/).map((l) => [l]);
    let map = null, start = 0;
    const first = rows.findIndex((r) => r.some((c) => c.trim()));
    if (delim && first >= 0) {
      map = headerMap(rows[first]);
      if (map) start = first + 1;
    }
    const header = !!map;
    if (!map) map = Object.fromEntries(TABLE_COLS.map((k, i) => [k, i]));
    const items = [], errors = [];
    for (let i = start; i < rows.length; i++) {
      const cells = rows[i];
      if (!cells.some((c) => c.trim())) continue;
      let it;
      if (cells.length === 1) {
        const line2 = cells[0].trim();
        const m = line2.match(/^(.+?)\s*(?:=|:|\s[-–—]\s)\s*(.+)$/);
        it = m ? { en: m[1], vi: m[2] } : { en: line2 };
      } else {
        it = {};
        for (const [k, idx] of Object.entries(map)) {
          const v = String(cells[idx] == null ? "" : cells[idx]).trim().replace(/\\n/g, "\n");
          if (v) it[k] = v;
        }
      }
      it.en = clean(it.en, 120);
      if (!it.en || it.en.length > 80) {
        errors.push(i + 1);
        continue;
      }
      if (it.vi) it.vi = clean(it.vi);
      items.push(it);
    }
    return { items, errors, header };
  }
  var csvCell = (v) => {
    v = String(v == null ? "" : v);
    return /[",\n\r;]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
  };
  var toCsv = (rows) => "\uFEFF" + [TABLE_COLS.map((k) => COL_LABELS[k]), ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n");
  var wordsToCsv = (words, ipaOf) => toCsv(words.map((w) => TABLE_COLS.map((k) => k === "ipaCustom" ? ipaOf(w) : w[k] || "")));
  var sampleCsv = () => toCsv([
    [
      "cutover",
      "quá trình cắt chuyển, chuyển đổi hệ thống",
      "n",
      "/ˈkʌtˌoʊvər/",
      "CẮT-âu-vơ",
      "The final cutover to the new software is scheduled for midnight.",
      "Việc chuyển đổi cuối cùng sang phần mềm mới được lên lịch vào nửa đêm.",
      "Thuật ngữ IT"
    ],
    ["impacts", "ảnh hưởng, tác động", "v", "", "", "The new policy directly impacts our daily workflow.", "", ""],
    ["resilient", "kiên cường, dẻo dai", "", "", "", "", "", ""]
  ]);

  // src/ui/download.js
  function download(name, content, type) {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const a = h("a", { href: url, download: name });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3e3);
  }

  // src/features/options/ai-filler.js
  var FATAL = ["auth", "no-key", "quota", "config"];
  var needsHelp = (w) => ["vi", "pos", "reading", "example"].some((k) => !w[k]);
  function createAiFiller({ state, send }) {
    let job = null;
    return {
      get busy() {
        return !!job;
      },
      stop() {
        if (job) job.stopped = true;
      },
      /**
       * Sửa thẳng vào items. Dòng tiến độ hiện ở #<box> (ẩn khi xong)
       * Trả { total, filled: các từ đã điền, failed, stopped, error }
       */
      async run(items, box) {
        job = { stopped: false };
        const mine = job, todo = items.filter(needsHelp), filled = [];
        let failed = 0, error = "";
        const progress = (text) => {
          $(`#${box}`).hidden = !text;
          $(`#${box}Text`).textContent = text;
        };
        for (const [i, it] of todo.entries()) {
          if (mine.stopped) break;
          progress(`${state.caps.llmName} đang điền ${i + 1}/${todo.length}: ${it.en}`);
          const r = await send({ type: "aiFill", en: it.en, context: it.context || "" });
          if (r && r.ok) {
            filled.push(fillBlanks(it, r));
            continue;
          }
          failed++;
          error = r && r.error || "lỗi không rõ";
          if (r && FATAL.includes(r.code)) break;
        }
        progress("");
        job = null;
        return { total: todo.length, filled, failed, stopped: mine.stopped, error };
      }
    };
  }

  // src/features/options/bulk-add.js
  var CSV_TYPE = "text/csv;charset=utf-8";
  function createBulkAdd(ctx) {
    const { state, send, flag } = ctx;
    const filler = createAiFiller(ctx);
    const input = $("#bulk");
    const useAi = () => state.caps.llm && $("#bulkAi").checked;
    $("#colList").append(...TABLE_COLS.flatMap((k, i) => [...i ? [h("span", { class: "sep" }, "|")] : [], lozenge(COL_LABELS[k], i < 2 ? "req" : "")]));
    function renderInfo() {
      const { items, errors, header } = parseWordTable(input.value);
      const parts = [];
      if (items.length || errors.length) {
        const noVi = items.filter((i) => !i.vi).length;
        parts.push(`Đọc được ${items.length} từ${header ? " (có dòng tiêu đề)" : ""}`);
        if (noVi) parts.push(useAi() ? `${noVi} từ chưa có nghĩa — AI sẽ điền` : `${noVi} từ chưa có nghĩa sẽ bị bỏ qua`);
        if (errors.length) parts.push(`${errors.length} dòng không đọc được (dòng ${errors.slice(0, 5).join(", ")}${errors.length > 5 ? "…" : ""})`);
      }
      $("#bulkInfo").textContent = parts.join(" · ");
    }
    input.addEventListener("input", renderInfo);
    $("#bulkAi").addEventListener("change", renderInfo);
    onBusyClick("#bulkAdd", async () => {
      const { items, errors } = parseWordTable(input.value);
      if (!items.length) {
        flag("error", "Không đọc được dòng nào", "Dạng ngắn: word - nghĩa. Dạng đầy đủ: các cột cách nhau bằng |");
        return;
      }
      const ai = useAi() ? await filler.run(items, "bulkProgress") : null;
      const r = await send({ type: "addWords", items });
      if (!r || !r.ok) {
        flag("error", "Chưa lưu được", "Tải lại trang này rồi thử lại.");
        return;
      }
      const skipped = errors.length + r.invalid, details = [];
      if (ai && ai.total) details.push(`AI đã điền ${ai.filled.length}/${ai.total} từ${ai.stopped ? " (đã dừng giữa chừng)" : ""}.${ai.failed ? ` Lỗi: ${ai.error}` : ""}`);
      if (skipped) details.push(`Bỏ qua ${skipped} dòng (không đọc được hoặc thiếu nghĩa) — các dòng đó vẫn giữ trong ô để bạn sửa.`);
      flag(r.added + r.updated ? "success" : "error", `Thêm ${r.added} từ, cập nhật ${r.updated} từ`, details.join(" "));
      input.value = items.filter((it) => !it.vi).map((it) => it.en).join("\n");
      renderInfo();
    });
    $("#template").addEventListener("click", () => {
      download("vocab-lock-mau.csv", sampleCsv(), CSV_TYPE);
      flag("success", "Đã tải file mẫu", "Mở bằng Excel / Google Sheets, điền tiếp rồi nhập lại ở mục “Nhập từ file”.");
    });
    for (const sel of ["#bulkStop", "#fillStop"]) $(sel).addEventListener("click", filler.stop);
    function renderFill() {
      const n = state.words.filter(isIncomplete).length;
      $("#aiFillSection").hidden = !state.caps.llm;
      $("#aiFillDesc").textContent = n ? `${n} từ đã lưu còn thiếu loại từ, cách đọc hoặc câu ví dụ. ${state.caps.llmName} chỉ điền phần còn trống, không sửa phần bạn đã nhập.` : "Các từ đã lưu đều có đủ loại từ, cách đọc và câu ví dụ.";
      $("#aiFillBtn").disabled = !n || filler.busy;
    }
    $("#aiFillBtn").addEventListener("click", async () => {
      const targets = state.words.filter(isIncomplete).map((w) => ({ ...w }));
      if (!targets.length || filler.busy) return;
      const running = filler.run(targets, "fillProgress");
      renderFill();
      const ai = await running;
      if (ai.filled.length) await send({ type: "fillWords", items: ai.filled });
      flag(
        ai.filled.length ? "success" : "error",
        `Đã bổ sung ${ai.filled.length}/${ai.total} từ`,
        [ai.stopped ? "Đã dừng giữa chừng." : "", ai.failed ? `Lỗi: ${ai.error}` : ""].filter(Boolean).join(" ")
      );
      renderFill();
    });
    return {
      onData() {
        $("#bulkAiRow").hidden = !state.caps.llm;
        renderInfo();
        renderFill();
      }
    };
  }

  // src/features/options/backup.js
  function today() {
    const d = /* @__PURE__ */ new Date(), two = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
  }
  function createBackupPanel({ client, send, flag }, { ipaOf }) {
    $("#export").addEventListener("click", async () => {
      const { words, settings } = await client.getState();
      download(`vocab-lock-${today()}.json`, createBackup(words, settings), "application/json");
      flag("success", `Đã xuất ${words.length} từ`, "File nằm trong thư mục Tải xuống.");
    });
    $("#exportCsv").addEventListener("click", async () => {
      const { words } = await client.getState();
      download(`vocab-lock-${today()}.csv`, wordsToCsv(words, ipaOf), CSV_TYPE);
      flag("success", `Đã xuất ${words.length} từ ra CSV`, "Mở được bằng Excel / Google Sheets.");
    });
    const replacing = () => $("input[name=mode]:checked").value === "replace";
    const confirmReplace = (n) => confirm(`Thay toàn bộ danh sách hiện tại bằng ${n} từ trong file?`);
    const failed = () => flag("error", "Chưa nhập được", "Tải lại trang này rồi thử lại.");
    async function importTable(text) {
      const { items, errors } = parseWordTable(text, { csv: true });
      const valid = items.filter((i) => i.vi), skipped = errors.length + items.length - valid.length;
      if (!valid.length) {
        flag("error", "Không đọc được từ nào trong file", "Cần ít nhất cột Từ và cột Nghĩa. Bấm “Tải file mẫu” để xem cách điền.");
        return;
      }
      const replace = replacing();
      if (replace && !confirmReplace(valid.length)) return;
      const r = await send({ type: replace ? "replaceWords" : "addWords", items: valid });
      if (!r || !r.ok) {
        failed();
        return;
      }
      flag("success", replace ? `Đã thay bằng ${r.count} từ` : `Nhập xong: thêm ${r.added}, cập nhật ${r.updated}`, skipped ? `Bỏ qua ${skipped} dòng thiếu từ hoặc nghĩa.` : "");
    }
    async function importJson(text) {
      const { words, settings, error } = readBackup(text);
      if (error) {
        flag("error", "File không hợp lệ", error);
        return;
      }
      const replace = replacing();
      if (replace && !confirmReplace(words.length)) return;
      const r = await send({ type: "importBackup", words, settings, replace });
      if (!r || !r.ok) failed();
      else if (replace) flag("success", `Đã thay bằng ${r.count} từ`);
      else flag("success", "Gộp xong", `Thêm ${r.added}, cập nhật ${r.updated}, giữ nguyên ${r.kept}.`);
    }
    $("#importFile").addEventListener("change", async (e) => {
      const file = e.target.files[0];
      e.target.value = "";
      if (!file) return;
      const text = await file.text();
      await (looksLikeJson(file.name, text) ? importJson : importTable)(text);
    });
  }

  // src/features/youtube/caption.css
  var caption_default = "/* Phụ đề tự vẽ trên trình phát */\n:host{all:initial;position:absolute;inset:0;z-index:58;pointer-events:none;display:block}\n.row{position:absolute;left:4%;right:4%;display:flex;justify-content:center}\n.box{box-sizing:border-box;max-width:80%;padding:.16em .42em .24em;border-radius:.22em;background:rgba(8,8,8,.75);color:#fff;\n  line-height:1.42;text-align:center;text-wrap:balance;overflow-wrap:anywhere;user-select:none;-webkit-user-select:none}\n.vi{color:#ffe08a;font-size:.9em;margin-top:.1em}\n.vi:empty{display:none}\n.solo .vi{color:#fff;font-size:1em;margin-top:0}\n.row[data-align=left]{justify-content:flex-start}\n.row[data-align=right]{justify-content:flex-end}\n.row:not([data-align=center]) .box{max-width:46%}\n.row[data-align=left] .box{text-align:left}\n.row[data-align=right] .box{text-align:right}\n.w{pointer-events:auto;cursor:pointer;padding:.14em .09em;margin:0 -.09em;border-radius:.16em;\n  text-decoration:none solid #ffd54a max(2px,.075em);text-underline-offset:.2em;text-decoration-skip-ink:none}\n.w.on{text-decoration-line:underline}\n.w:hover{background:rgba(255,255,255,.2)}\n.row.look .w.on{text-decoration-line:none}\n.sp{padding:.14em 0;text-decoration:none solid #ffd54a max(2px,.075em);text-underline-offset:.2em;text-decoration-skip-ink:none}\n.row .look.look{text-decoration-line:underline;background:rgba(255,213,74,.3)}\n.look:not(.a){padding-left:0;margin-left:0;border-top-left-radius:0;border-bottom-left-radius:0}\n.look:not(.z){padding-right:0;margin-right:0;border-top-right-radius:0;border-bottom-right-radius:0}\n.row.drag .w{cursor:text}\n.row.drag .w:not(.look):hover{background:none}\n";

  // src/features/youtube/page.js
  var isShorts = () => location.pathname.startsWith("/shorts/");
  var playerId = () => isShorts() ? "shorts-player" : "movie_player";
  var player = () => document.getElementById(playerId());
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
    let line2 = null, sub = "", words = [], gaps = [], on = -1, over = null, drag = null, px = 0, bottom = 0;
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
      if (!line2) return;
      const pad = parseFloat(getComputedStyle(box).paddingLeft) * 2;
      const w = Math.max(text.getBoundingClientRect().width, sub ? viText.getBoundingClientRect().width : 0);
      if (w) box.style.width = `${Math.ceil(w + pad) + 1}px`;
    }
    function reveal() {
      en.style.display = cfg.en ? "" : "none";
      box.classList.toggle("solo", !cfg.en);
      row.style.display = line2 && (cfg.en || sub) ? "" : "none";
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
      if (next !== line2) {
        line2 = next;
        on = -1;
        endDrag();
        row.classList.remove("look");
        const span = (cls, t) => {
          const s = document.createElement("span");
          s.className = cls;
          s.textContent = t;
          return s;
        };
        words = line2 ? line2.words.map((w) => span("w", w.t)) : [];
        gaps = words.slice(1).map(() => span("sp", " "));
        text.replaceChildren(...words.flatMap((w, i2) => gaps[i2] ? [w, gaps[i2]] : [w]));
        if (line2) layout();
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
        return bottom + Math.max(line2 ? box.offsetHeight : 0, px * (cfg.en && cfg.vi ? 4.7 : 3.3));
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

  // src/features/options/stt-form.js
  var SAMPLE = "assets/nghe-thu.wav";
  var SAMPLE_MS = 4800;
  function createSttForm({ state, send }) {
    const base = $("#sttBase"), key = $("#sttKey"), model = $("#sttModel");
    const say = (...args) => setMsg($("#sttMsg"), ...args);
    function keyHint() {
      const { stt } = state.config;
      key.placeholder = stt.hasKey && stt.baseUrl === normStt({ baseUrl: base.value }).baseUrl ? `Đã lưu: ${stt.masked} — để trống để giữ key cũ` : "Để trống nếu máy chủ không đặt key";
    }
    base.addEventListener("input", keyHint);
    onBusyClick("#sttSave", async () => {
      say("info", "Đang gửi một câu tiếng Anh cho máy chủ nghe thử…", { loading: true });
      const wav = bufToB64(await (await fetch(SAMPLE)).arrayBuffer());
      const r = await send({ type: "saveStt", baseUrl: base.value.trim(), key: key.value.trim(), model: model.value.trim(), wav });
      if (!r || !r.ok) {
        say("error", r && r.error || "Không gọi được máy chủ.");
        return;
      }
      await state.loadConfig();
      const heard = `Đã lưu. Máy chủ nghe được: “${r.text}”, mất ${seconds(r.ms)} giây cho đoạn dài ${seconds(SAMPLE_MS)} giây.`;
      const notes = [
        r.ms > SAMPLE_MS && "Chậm hơn tốc độ nói nên video sẽ phải dừng chờ, thử model nhẹ hơn hoặc bấm lại lần nữa (lần đầu máy chủ còn nạp model).",
        !r.exact && "Máy chủ không trả mốc thời gian từng từ nên giọng Việt khớp hình kém hơn."
      ].filter(Boolean);
      say(notes.length ? "info" : "success", [heard, ...notes].join(" "));
    });
    $("#sttClear").addEventListener("click", async () => {
      if (!confirm("Xóa cấu hình máy chủ nghe (kể cả API key) khỏi máy?")) return;
      await send({ type: "clearStt" });
      say("", "");
      state.loadConfig();
    });
    return {
      fill() {
        const { stt } = state.config;
        base.value = stt.baseUrl;
        model.value = stt.model;
        key.value = "";
        $("#sttClear").hidden = !stt.baseUrl;
        keyHint();
      }
    };
  }

  // src/features/options/tts-form.js
  var OPENAI_VOICES = ["alloy", "ash", "coral", "echo", "fable", "nova", "onyx", "sage", "shimmer"];
  var SLOW_MS = 8e3;
  function voicesOf(model) {
    if (!model || /gemini/i.test(model)) return GEMINI_VOICES.map((v) => ({ value: v.id, label: v.id, desc: v.male ? "Nam" : "Nữ" }));
    return model.includes("/") ? [] : OPENAI_VOICES.map((v) => ({ value: v, label: v }));
  }
  function createTtsForm({ state, send }, { useVoice }) {
    const base = $("#ttsBase"), key = $("#ttsKey"), model = $("#ttsModel"), voice = $("#ttsVoice");
    const say = (...args) => setMsg($("#ttsMsg"), ...args);
    const values = () => ({ baseUrl: base.value.trim(), key: key.value.trim(), model: model.value.trim(), voice: voice.value.trim() });
    let models = [], audio = null;
    const modelBox = combobox(model, {
      getItems: () => models.map((m) => ({ value: m.id, label: m.id })),
      emptyText: "Chưa có danh sách — bấm “Tải danh sách” để lấy các model đang có."
    });
    combobox(voice, {
      getItems: () => voicesOf(model.value),
      emptyText: "Model này không có danh sách giọng, gõ tên giọng bằng tay.",
      noneText: "Không có giọng nào khớp"
    });
    function keyHint() {
      const { tts, dub, llm } = state.config, at = normTts({ baseUrl: base.value }).baseUrl;
      const near = [dub, llm].find((c) => c.hasKey && c.baseUrl === at);
      key.placeholder = tts.hasKey && tts.baseUrl === at ? `Đã lưu: ${tts.masked} — để trống để giữ key cũ` : near ? `Để trống để dùng key của ${near === dub ? "AI dịch lời thoại" : "AI chính"} (${near.masked})` : "API key";
    }
    base.addEventListener("input", keyHint);
    onBusyClick("#ttsList", async () => {
      say("info", "Đang tải danh sách model…", { loading: true });
      const r = await send({ type: "listTtsModels", ...values() });
      if (!r || !r.ok) {
        say("error", r && r.error || "Không tải được danh sách.");
        return;
      }
      models = r.models;
      say("success", models.length ? `Có ${models.length} model đọc chữ.` : "Máy chủ không trả về model đọc chữ nào, gõ tên model bằng tay.");
      model.focus();
      if (models.length) modelBox.open(true);
    });
    onBusyClick("#ttsSave", async () => {
      setStatus("#dubStatus", "busy");
      say("info", "Đang tạo giọng đọc thử…", { loading: true });
      const r = await send({ type: "saveTts", ...values() });
      if (!r || !r.ok) {
        setStatus("#dubStatus", "err");
        say("error", r && r.error || "Không gọi được máy chủ TTS.");
        return;
      }
      await state.loadConfig();
      await useVoice("tts");
      say("success", `Đã lưu, thuyết minh dùng giọng ${r.name}. Câu thử tạo mất ${seconds(r.ms)} giây${r.ms > SLOW_MS ? ", hơi chậm: lúc mới bật sẽ phải chờ lâu hơn" : ""}.`);
      if (audio) audio.pause();
      audio = new Audio(`data:${r.type};base64,${r.b64}`);
      audio.play().catch(() => say("error", "Máy chủ có trả lời nhưng trình duyệt không phát được âm thanh đó."));
    });
    $("#ttsClear").addEventListener("click", async () => {
      if (!confirm("Xóa cấu hình máy chủ TTS (kể cả API key và âm thanh đã lưu) khỏi máy?")) return;
      await send({ type: "clearTts" });
      await useVoice(state.settings.dubEdgeVoice);
      say("", "");
      state.loadConfig();
    });
    return {
      say,
      fill() {
        const { tts, dub, llm } = state.config;
        const near = [dub, llm].find((c) => c.baseUrl && c.preset === "custom" && c.format === "openai");
        base.value = tts.baseUrl || (near ? near.baseUrl : "");
        model.value = tts.model;
        voice.value = tts.voice;
        key.value = "";
        $("#ttsClear").hidden = !tts.baseUrl;
        keyHint();
      }
    };
  }

  // src/features/options/dub.js
  var SLOW_LLM_MS = 6e3;
  var SAMPLE2 = "Chào bạn, mình sẽ thuyết minh video cho bạn. Năm 2026, các model AI viết code nhanh hơn 30% so với năm ngoái.";
  var NO_VOICE = "Trình duyệt này không có giọng đọc tiếng Việt. Hãy dùng Microsoft Edge, hoặc chọn máy chủ TTS của bạn.";
  var SOURCE_HELP = {
    youtube: "Video không có phụ đề tiếng Anh thì mới nghe tiếng video. Nghe bằng Deepgram thì Vocab Lock hỏi trước, vì tốn tiền.",
    auto: "Có phụ đề của kênh thì dùng. Phụ đề YouTube tự tạo, hoặc không có phụ đề, thì nghe tiếng video luôn, không hỏi lại.",
    listen: "Nghe mọi video bạn bật thuyết minh hoặc phụ đề Việt, kể cả video có phụ đề của kênh."
  };
  var EAR_MISSING = { deepgram: "Chưa có key Deepgram", server: "Chưa cấu hình xong máy chủ nghe" };
  function createVoice(ctx) {
    const { state, findVoice } = ctx;
    const select = $("#dubVoice"), say = (...args) => setMsg($("#dubMsg"), ...args);
    setupSelect("#dubVoice");
    let edgeVoice;
    let waiting = false;
    let utterance = null;
    async function use(voice) {
      waiting = false;
      select.value = voice;
      await state.save({ dubVoice: voice });
    }
    const tts = createTtsForm(ctx, { useVoice: use });
    function render() {
      const own = select.value === "tts", { ready, name } = state.config.tts, missing = !own && edgeVoice === null;
      $("#ttsBox").hidden = !own;
      $("#dubTry").hidden = own;
      $("#dubTry").disabled = edgeVoice === null;
      $("#ttsAlt").textContent = state.settings.dubEdgeVoice === "edge-male" ? "giọng Nam Minh của Edge" : "giọng Hoài My của Edge";
      if (own) setStatus("#dubStatus", ready ? "ok" : "none", ready && `TTS · ${name}`);
      else if (edgeVoice !== void 0) setStatus("#dubStatus", edgeVoice ? "ok" : "none", edgeVoice ? "Sẵn sàng" : "Không có giọng Việt");
      say(missing ? "info" : "", missing ? NO_VOICE : "");
    }
    select.addEventListener("change", () => {
      waiting = select.value === "tts" && !state.config.tts.ready;
      render();
      if (waiting) tts.say("info", "Điền xong rồi bấm “Lưu & nghe thử” để bắt đầu dùng giọng này.");
      else use(select.value);
    });
    $("#dubTry").addEventListener("click", async () => {
      const voice = await findVoice(select.value);
      if (!voice) return;
      speechSynthesis.cancel();
      utterance = Object.assign(new SpeechSynthesisUtterance(SAMPLE2), {
        voice,
        lang: "vi-VN",
        onend: () => say("", ""),
        onerror: (e) => {
          if (e.error !== "interrupted" && e.error !== "canceled") say("error", "Không đọc được, kiểm tra mạng rồi thử lại.");
        }
      });
      say("info", "Đang đọc thử…", { loading: true });
      speechSynthesis.speak(utterance);
    });
    findVoice("edge-female").then((v) => {
      edgeVoice = v;
      render();
    });
    return {
      onSettings() {
        if (!waiting) select.value = state.settings.dubVoice;
        render();
      },
      onConfig() {
        tts.fill();
        render();
      }
    };
  }
  function createFontPicker({ browser }) {
    const input = $("#dubCapFont");
    let fonts = [];
    combobox(input, { getItems: () => [{ value: "", label: "Giống YouTube (mặc định)" }, ...fonts], noneText: "Máy bạn không có phông nào khớp" });
    function help() {
      const name = input.value.trim().toLowerCase();
      const known = !name || !fonts.length || fonts.some((f) => f.value.toLowerCase() === name || f.label.toLowerCase() === name);
      $("#dubCapFontHelp").textContent = known ? "Chọn trong các phông có trên máy bạn, hoặc gõ tên để tìm." : "Máy bạn chưa cài phông này nên phụ đề vẫn dùng phông mặc định.";
    }
    input.addEventListener("input", help);
    input.addEventListener("change", help);
    help();
    browser.fonts().then((list) => {
      fonts = list.sort((a, b) => a.label.localeCompare(b.label));
      help();
    });
  }
  function createDub(ctx) {
    const { state, flag } = ctx;
    const llm = createLlmForm(ctx, {
      slot: "dub",
      ids: {
        preset: "dubPreset",
        format: "dubFormat",
        base: "dubBase",
        baseHelp: "dubBaseHelp",
        key: "dubKey",
        keyOpt: "dubKeyOpt",
        keyHelp: "dubKeyHelp",
        model: "dubModel",
        list: "dubList",
        msg: "dubAiMsg",
        save: "dubSave",
        clear: "dubClear",
        status: "dubAiStatus"
      },
      onSaved: (r) => `Kết nối thành công — thuyết minh dùng ${r.name} · ${r.model}, gọi thử mất ${seconds(r.ms)} giây.${r.ms > SLOW_LLM_MS ? " Hơi chậm cho thuyết minh, nên chọn model nhanh hơn." : ""}`,
      clear: { ask: "Xóa AI riêng (kể cả API key) và quay về dùng AI chính để dịch thuyết minh?", flag: ["Đã xóa AI riêng", "Thuyết minh dùng lại AI chính."] }
    });
    const voice = createVoice(ctx);
    const deepgram = createKeyForm(ctx, {
      prefix: "dubDg",
      command: "saveDeepgram",
      keyLabel: "Deepgram API key",
      extra: () => ({}),
      checking: "Đang kiểm tra key với Deepgram…",
      done: "Kết nối thành công.",
      onSaved: () => flag("success", "Đã kết nối Deepgram")
    });
    deepgram.key.addEventListener("keydown", (e) => {
      if (e.key === "Enter") deepgram.save();
    });
    const stt = createSttForm(ctx);
    function renderSource() {
      const { dubSource, dubEar } = state.settings, { stt: own, deepgram: dg } = state.config;
      const server = dubEar === "server", ready = !!(server ? own.ready : dg.set);
      $("#sttBox").hidden = !server;
      $("#dubDgBox").hidden = server;
      setStatus("#dubDgStatus", ready ? "ok" : "none", ready && (server ? `Máy chủ · ${own.name}` : "Deepgram"));
      $("#dubSourceHelp").textContent = !ready && dubSource !== "youtube" ? `${EAR_MISSING[dubEar]} nên vẫn đang dùng phụ đề của YouTube.` : SOURCE_HELP[dubSource];
    }
    for (const id of ["dubSource", "dubEar", "dubOrigVolume", "dubRate", "dubMaxRate", "dubCapSize", "dubCapAlign"]) setupSelect("#" + id);
    createFontPicker(ctx);
    const fields = bindFields(state, {
      dubSource: choice("#dubSource"),
      dubEar: choice("#dubEar"),
      dubOrigVolume: choice("#dubOrigVolume"),
      dubRate: choice("#dubRate"),
      dubMaxRate: choice("#dubMaxRate"),
      dubCapEn: check("#dubCapEn"),
      dubCapVi: check("#dubCapVi"),
      dubCapFont: choice("#dubCapFont"),
      dubCapSize: choice("#dubCapSize"),
      dubCapAlign: choice("#dubCapAlign")
    });
    const preview = createCaption({ player: $("#dubCapDemo"), height: 380 });
    const line2 = { i: 1, line: { words: "Captions will look like this.".split(" ").map((t) => ({ t })) } };
    return {
      onSettings() {
        const { settings } = state;
        fields.fill();
        $("#dubMaxField").hidden = settings.dubRate > 0;
        preview.style(settings);
        preview.show(line2, settings.dubCapVi ? "Phụ đề sẽ trông như thế này." : "");
        voice.onSettings();
        renderSource();
      },
      onConfig() {
        const { dub, llm: main, deepgram: dg } = state.config;
        llm.fill();
        if (dub.ready) setStatus("#dubAiStatus", "ok", `AI riêng · ${dub.name}`);
        else setStatus("#dubAiStatus", "none", main.ready && `Dùng chung AI chính · ${main.name}`);
        deepgram.fill(dg);
        stt.fill();
        renderSource();
        voice.onConfig();
      }
    };
  }

  // src/core/util/random.js
  var shuffle = (a) => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  // src/core/words/grading.js
  function meanings(vi) {
    return String(vi || "").split(/[,;\/|\n]+/).map((s) => s.trim()).filter(Boolean);
  }
  function findInSentence(sentence2, en) {
    const esc = String(en).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
    if (!esc) return null;
    const m = String(sentence2 || "").match(new RegExp(`\\b(${esc}[a-z]*)\\b`, "i"));
    return m ? m[1] : null;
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

  // src/features/options/general.js
  var MAX_MINUTES = 1440;
  var MODES = {
    meaning: { desc: "Hiện từ tiếng Anh, bạn gõ nghĩa tiếng Việt." },
    reverse: { desc: "Hiện nghĩa tiếng Việt, bạn gõ lại từ tiếng Anh." },
    choice: {
      desc: "Chọn 1 trong 4 nghĩa. Cần ít nhất 4 từ có nghĩa khác nhau.",
      needs: ({ words }) => words.length < 4 ? ["Cần ≥ 4 từ"] : []
    },
    cloze: {
      desc: "Điền từ vào câu. Có mô hình AI thì tạo câu mới mỗi lần; không có thì dùng câu ví dụ hoặc câu gốc lúc bạn lưu từ.",
      tags: ({ caps }) => [caps.llm ? lozenge(`Dùng ${caps.llmName}`, "discovery") : lozenge("Tốt hơn khi có AI")]
    },
    speak: {
      desc: "Đọc to từ vào micro, Deepgram nghe ra đúng từ thì mở khóa.",
      needs: ({ caps }) => !caps.deepgram ? ["Cần Deepgram"] : !caps.mic ? ["Cần quyền micro"] : [],
      tags: () => [lozenge("Deepgram", "discovery")]
    }
  };
  function createGeneral({ state, send, flag }) {
    setupSelect("#sAccent");
    const fields = bindFields(state, {
      enabled: check("#sEnabled"),
      pauseMedia: check("#sPauseMedia"),
      ignoreAccents: check("#sAccents"),
      autoLearnStreak: number("#sAuto", 0, 50, 0),
      accent: choice("#sAccent"),
      autoSpeak: check("#sAutoSpeak")
    });
    function saveInterval() {
      const { minMinutes, maxMinutes } = state.settings;
      const min = clampInt($("#sMin").value, 1, MAX_MINUTES, minMinutes);
      state.save({ minMinutes: min, maxMinutes: Math.max(min, clampInt($("#sMax").value, 1, MAX_MINUTES, maxMinutes)) });
    }
    for (const sel of ["#sMin", "#sMax"]) $(sel).addEventListener("change", saveInterval);
    function setMode(mode, on) {
      const modes = { ...state.settings.modes, [mode]: on };
      if (!Object.values(modes).some(Boolean)) modes.meaning = true;
      state.save({ modes });
    }
    async function tryMode(mode) {
      const r = await send({ type: "quizNow", mode });
      if (r && r.ok && r.already) flag("info", "Đang có câu hỏi chờ", "Trả lời câu hỏi hiện tại trên trang web trước đã.");
      else if (r && r.ok) flag("success", "Đã gửi câu hỏi", "Mở một trang web bất kỳ (vd Facebook) để thấy màn hình hỏi.");
      else if (r && r.reason === "empty") flag("error", "Chưa có từ nào đang học");
      else flag("error", "Chưa dùng được kiểu này", "Kiểm tra lại yêu cầu ghi bên cạnh (key, quyền micro, số lượng từ, câu ví dụ).");
    }
    function modeRow([mode, { desc, needs = () => [], tags = () => [] }]) {
      const missing = needs(state);
      return h(
        "label",
        { class: "mode" + (missing.length ? " disabled" : "") },
        h("input", { type: "checkbox", checked: !!state.settings.modes[mode], "aria-label": MODE_LABELS[mode], onchange: (e) => setMode(mode, e.target.checked) }),
        h(
          "div",
          { class: "info" },
          h("div", { class: "t" }, MODE_LABELS[mode], tags(state), missing.map((x) => lozenge(x, "warning"))),
          h("div", { class: "d" }, desc)
        ),
        h("button", { class: "btn subtle", type: "button", title: "Hỏi thử kiểu này ngay", onclick: () => tryMode(mode) }, icon("play", 14), h("span", {}, "Thử"))
      );
    }
    function renderModes() {
      const box = $("#modes");
      if (!box.contains(document.activeElement)) box.replaceChildren(...Object.entries(MODES).map(modeRow));
    }
    return {
      onData: renderModes,
      onSettings() {
        fields.fill();
        $("#sMin").value = state.settings.minMinutes;
        $("#sMax").value = state.settings.maxMinutes;
        renderModes();
      }
    };
  }

  // src/features/options/shortcuts.js
  var INLINE = {
    "translate-selection": "#scTranslate",
    "save-selection": "#scSave",
    "quick-meaning": "#scQuick",
    "ocr-region": "#scOcr",
    "translate-page": "#scPage"
  };
  var LABELS = {
    "translate-selection": "Dịch đầy đủ (nghĩa, phát âm, ví dụ…)",
    "quick-meaning": "Chỉ dịch nghĩa (nhanh)",
    "save-selection": "Lưu từ đang bôi đen",
    "ocr-region": "Dịch vùng trên màn hình (OCR bằng AI)",
    "translate-page": "Dịch nội dung chính của trang (AI)",
    _execute_action: "Mở popup Vocab Lock"
  };
  var FULL = "Dịch đầy đủ: nghĩa, phát âm, ví dụ…";
  var GESTURES = [
    { name: "Giữ Alt + nhấp đúp vào từ", desc: FULL, on: (s) => s.translateTrigger === "altdblclick" },
    { name: "Nhấn Ctrl 2 lần khi đang bôi đen", desc: FULL, on: (s) => s.translateTrigger === "ctrldouble" },
    { name: "Bôi đen chữ → nút ✨", desc: "Dịch đầy đủ ngay cạnh chữ vừa bôi đen", on: (s) => s.quickTranslate !== false },
    { name: "Chuột phải → Dịch … bằng AI", desc: "Dịch đầy đủ khi đang bôi đen chữ" },
    { name: "Chuột phải → Dịch vùng trên màn hình bằng AI", desc: "Kéo chọn một vùng để OCR + dịch" },
    { name: "Chuột phải → Lưu … vào Vocab Lock", desc: "Lưu từ đang bôi đen kèm ngữ cảnh" },
    { name: "Kéo chuột qua phụ đề YouTube", desc: "Dịch cả cụm từ theo ngữ cảnh, khi đang bật thuyết minh hoặc phụ đề Việt" }
  ];
  function keys(shortcut) {
    const text = String(shortcut || "").trim();
    return text ? text.split(/\s*\+\s*/).map((k) => h("kbd", {}, k)) : [h("span", { class: "sc-empty" }, "Chưa đặt"), h("span", { class: "sc-warn" }, "Phím bị trùng hoặc chưa gán")];
  }
  var line = (name, desc, end) => h(
    "div",
    { class: "sc-line" },
    h("div", { class: "sc-action" }, h("div", { class: "t" }, name), desc ? h("div", { class: "d" }, desc) : null),
    end
  );
  function createShortcuts({ state, browser }) {
    async function renderKeys() {
      const list = await browser.shortcuts();
      for (const [name, sel] of Object.entries(INLINE)) {
        const { shortcut } = list.find((c) => c.name === name) || {};
        const unset = name === "translate-page" && !shortcut;
        $(sel).replaceChildren(...unset ? [h("span", { class: "sc-empty" }, "Chưa gán — gán tại chrome://extensions/shortcuts")] : keys(shortcut));
      }
      const rows = list.filter((c) => c.name === "_execute_action" || c.description).map((c) => line(LABELS[c.name] || c.description || c.name, "", h("span", { class: "sc-keys" }, keys(c.shortcut))));
      $("#scTable").replaceChildren(...rows.length ? rows : [h("div", { class: "helper" }, "Trình duyệt không trả về phím tắt nào.")]);
    }
    for (const sel of ["#tShortcutBtn", "#scChangeBtn"]) $(sel).addEventListener("click", () => browser.openShortcutSettings());
    window.addEventListener("focus", renderKeys);
    renderKeys();
    return {
      onSettings() {
        $("#scMouse").replaceChildren(...GESTURES.map(({ name, desc, on }) => line(
          name,
          desc,
          on ? h("div", { class: "sc-tags" }, on(state.settings) ? lozenge("Đang dùng", "success") : lozenge("Tắt")) : null
        )));
      }
    };
  }

  // src/features/options/state.js
  var SCHEDULE = ["enabled", "minMinutes", "maxMinutes"];
  var SAVED_FLAG_MS = 250;
  function createState({ client, flag }) {
    const sections = [];
    const tell = (event) => {
      for (const s of sections) if (s[event]) s[event]();
    };
    let flagTimer = 0;
    let saving = 0;
    async function loadData() {
      const [d, { pronCache }] = await Promise.all([client.getState(), client.storage.get("pronCache")]);
      Object.assign(state, { words: d.words, caps: d.caps, pronCache: pronCache || {} });
      return d;
    }
    const state = {
      words: [],
      pronCache: {},
      settings: normSettings(),
      caps: { llm: false, llmName: "AI", deepgram: false, mic: false },
      /** Cấu hình AI đang lưu; không chứa key, chỉ có vài ký tự đầu cuối để nhận ra */
      config: { llm: {}, dub: {}, tts: {}, stt: {}, deepgram: {}, ms: {} },
      async start(list) {
        sections.push(...list);
        state.settings = (await loadData()).settings;
        tell("onData");
        tell("onSettings");
        await state.loadConfig();
        tell("onReady");
      },
      async reload() {
        await loadData();
        tell("onData");
      },
      async loadConfig() {
        const c = await client.send({ type: "getAiConfig" });
        if (!c || !c.ok) return;
        state.config = c;
        tell("onConfig");
      },
      /** Đổi vài mục cài đặt; các mục khác giữ nguyên kể cả khi nơi khác vừa sửa */
      async save(patch) {
        const reschedule = SCHEDULE.some((k) => k in patch && patch[k] !== state.settings[k]);
        state.settings = normSettings({ ...state.settings, ...patch });
        saving++;
        const r = await client.send({ type: "patchSettings", patch, reschedule });
        saving--;
        if (!r || !r.ok) {
          flag("error", "Chưa lưu được", "Tải lại trang này rồi thử lại.");
          return;
        }
        if (saving) return;
        state.settings = r.settings;
        tell("onSettings");
        clearTimeout(flagTimer);
        flagTimer = setTimeout(() => flag("success", "Đã lưu thay đổi"), SAVED_FLAG_MS);
      }
    };
    client.storage.watch((c) => {
      if (c.words || c.pronCache || c.aiCaps) state.reload();
      if (!c.settings || !c.settings.newValue || saving) return;
      const now = normSettings(c.settings.newValue);
      if (JSON.stringify(now) === JSON.stringify(state.settings)) return;
      state.settings = now;
      tell("onSettings");
    });
    return state;
  }

  // src/features/options/translate-preview.js
  var detail = (text) => h("div", { class: "t-detail" }, text.split("\n").map((l) => l.trim()).filter(Boolean).map((line2) => {
    const m = line2.match(/^([^:：]{1,40})[:：]\s*(.*)$/);
    return h("div", { class: "t-line" }, m ? [h("b", {}, m[1] + ":"), " " + m[2]] : line2);
  }));
  var sentence = (r) => [
    h("div", { class: "t-head" }, h("div", { class: "t-big" }, r.translation || "")),
    r.detail ? detail(r.detail) : null,
    r.words && r.words.length ? h(
      "div",
      { class: "t-sub" },
      h("div", { class: "t-sub-t" }, "Từ đáng học"),
      h("div", { class: "t-words" }, r.words.map((w) => h("div", { class: "t-word" }, h("b", {}, w.en || ""), " – " + (w.vi || ""))))
    ) : null
  ];
  function word(r) {
    const meta = [r.pos, r.reading].filter(Boolean).join(" · ");
    return [
      h("div", { class: "t-head" }, h("div", { class: "t-en" }, r.text || ""), meta ? h("div", { class: "small subtlest" }, meta) : null, h("div", { class: "t-big" }, r.vi || "")),
      r.detail ? detail(r.detail) : null,
      r.example ? h("div", { class: "t-ex" }, h("div", { class: "t-ex-en" }, r.example), r.exampleVi ? h("div", { class: "t-ex-vi" }, r.exampleVi) : null) : null
    ];
  }
  var previewNodes = (r) => (r.mode === "sentence" ? sentence(r) : word(r)).filter(Boolean);

  // src/features/options/translate.js
  var MAX_INSTRUCTIONS = 1e3;
  var MAX_TEMPLATE = 4e3;
  var NEEDS_AI = ["#tStyle", "#tTrigger", "#tInstr", "#tTemplate", "#tTry", "#tUseDefault", "#tResetDefault", "#tQuick", "#tQuickAi", "#tApplyFill", "#tTryBtn", "#tStyle-dd", "#tTrigger-dd"];
  var asItems = (all) => Object.entries(all).map(([value, { label, desc }]) => ({ value, label, desc }));
  function createTranslate({ state, send }) {
    setupSelect("#tStyle", asItems(TRANSLATE_STYLES));
    setupSelect("#tTrigger", asItems(TRANSLATE_TRIGGERS));
    $("#tTemplate").placeholder = DEFAULT_TRANSLATE_TEMPLATE;
    const fields = bindFields(state, {
      translateStyle: choice("#tStyle"),
      translateTrigger: choice("#tTrigger"),
      translateInstructions: longText("#tInstr", MAX_INSTRUCTIONS),
      translateTemplate: longText("#tTemplate", MAX_TEMPLATE),
      quickTranslate: check("#tQuick"),
      translateApplyToFill: check("#tApplyFill"),
      quickSource: { sel: "#tQuickAi", read: (el) => el.checked ? "ai" : "mt", show: (el, v) => {
        el.checked = v === "ai";
      } }
    });
    function useTemplate(text) {
      $("#tTemplate").value = text;
      state.save({ translateTemplate: cleanText(text, MAX_TEMPLATE) });
    }
    $("#tUseDefault").addEventListener("click", () => useTemplate(DEFAULT_TRANSLATE_TEMPLATE));
    $("#tResetDefault").addEventListener("click", () => useTemplate(""));
    async function tryTranslate() {
      const say = (...args) => setMsg($("#tMsg"), ...args);
      const text = clean($("#tTry").value, 1e3), box = $("#tPreview");
      if (!text) {
        say("error", "Nhập chữ cần dịch trước đã.");
        return;
      }
      $("#tTryBtn").disabled = true;
      say("ai", `${state.caps.llmName || "AI"} đang dịch…`, { loading: true });
      box.hidden = true;
      const r = await send({
        type: "aiTranslate",
        text,
        context: "",
        style: $("#tStyle").value,
        instructions: cleanText($("#tInstr").value, MAX_INSTRUCTIONS),
        template: $("#tTemplate").value.trim() || DEFAULT_TRANSLATE_TEMPLATE
      });
      $("#tTryBtn").disabled = !state.caps.llm;
      if (!r || !r.ok) {
        say("error", r && r.error || "Không gọi được AI.");
        return;
      }
      say("", "");
      box.replaceChildren(...previewNodes(r));
      box.hidden = false;
    }
    $("#tTryBtn").addEventListener("click", tryTranslate);
    return {
      onSettings: fields.fill,
      onData() {
        const ready = !!state.caps.llm;
        $("#tStatus").textContent = ready ? `Sẵn sàng · ${state.caps.llmName}` : "Chưa cấu hình";
        $("#tStatus").className = `lz ${ready ? "success" : ""}`;
        $("#tNeed").hidden = ready;
        for (const sel of NEEDS_AI) $(sel).disabled = !ready;
      }
    };
  }

  // src/core/speech/pronunciation.js
  var PRON_RETRY_MS = 7 * 24 * 3600 * 1e3;
  function pronFor(p, accent) {
    if (!p || !p.found) return { ipa: "", audio: "" };
    return accent === "uk" ? { ipa: p.ipaUK || p.ipaUS || "", audio: p.audioUK || p.audioUS || "" } : { ipa: p.ipaUS || p.ipaUK || "", audio: p.audioUS || p.audioUK || "" };
  }
  var shownIpa = (word2, entry, accent) => word2 && word2.ipaCustom || pronFor(entry, accent).ipa || word2 && word2.ipaAI || "";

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

  // src/features/options/word-editor.js
  var field = (label, input, cls = "", helper = "") => h(
    "div",
    { class: `field ${cls}` },
    h("label", { class: "flabel" }, label),
    h("div", { class: "tf" }, input),
    helper ? h("div", { class: "helper" }, helper) : null
  );
  function editorRow({ state, send, flag }, w, onClose) {
    const autoIpa = shownIpa({ ipaAI: w.ipaAI }, state.pronCache[wordKey(w.en)], state.settings.accent);
    const input = (value, placeholder, attrs) => h("input", { value: value || "", placeholder, ...attrs });
    const code = { spellcheck: "false" };
    const f = {
      en: input(w.en, "vd: cutover", code),
      vi: input(w.vi, "Nhiều nghĩa cách nhau bằng dấu phẩy"),
      pos: input(w.pos, "n, v, adj, adv…", code),
      ipaCustom: input(w.ipaCustom, autoIpa ? `${autoIpa} (tự động)` : "/ˈkʌtˌoʊvər/", code),
      reading: input(w.reading, "vd: CẮT-âu-vơ"),
      example: input(w.example, "Câu ví dụ tiếng Anh"),
      exampleVi: input(w.exampleVi, "Dịch câu ví dụ"),
      note: h("textarea", { value: w.note || "", placeholder: "Ghi chú (Enter để xuống dòng)", rows: "2" })
    };
    const msg = h("div", { class: "imsg" });
    async function save() {
      const fields = Object.fromEntries(Object.entries(f).map(([k, el]) => [k, el.value]));
      const r = await send({ type: "editWord", id: w.id, fields });
      if (r && r.ok) {
        flag("success", "Đã lưu thay đổi");
        await state.reload();
        onClose();
      } else if (r && r.code === "missing") flag("error", "Thiếu thông tin", "Cần nhập cả từ và nghĩa.");
      else if (r && r.code === "dup") flag("error", "Từ bị trùng", `“${fields.en.trim()}” đã có trong danh sách.`);
      else flag("error", "Chưa lưu được", r && r.code === "gone" ? "Từ này vừa bị xóa ở nơi khác." : "Tải lại trang này rồi thử lại.");
    }
    async function suggest() {
      aiBtn.disabled = true;
      setMsg(msg, "ai", `${state.caps.llmName} đang điền…`, { loading: true });
      const r = await send({ type: "aiFill", en: f.en.value, context: w.context || "" });
      aiBtn.disabled = false;
      if (!r || !r.ok) {
        setMsg(msg, "error", r && r.error || "Không gọi được AI.");
        return;
      }
      const empty = (k) => !f[k].value.trim();
      const put = (k, v) => {
        if (empty(k) && v) f[k].value = v;
      };
      put("vi", r.vi);
      put("pos", r.pos);
      put("reading", r.reading);
      if (empty("example") && r.example) {
        f.example.value = r.example;
        put("exampleVi", r.exampleVi);
      }
      if (!autoIpa) put("ipaCustom", r.ipaAI);
      setMsg(msg, "ai", "Đã điền các ô trống — kiểm tra lại rồi bấm Lưu.");
    }
    const aiBtn = state.caps.llm ? btn("Điền ô trống bằng AI", { kind: "discovery", icon: "sparkles", onclick: suggest }) : null;
    for (const el of Object.values(f)) {
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && (el !== f.note || e.ctrlKey || e.metaKey)) {
          e.preventDefault();
          save();
        }
        if (e.key === "Escape") onClose();
      });
    }
    const grow = autoGrow(f.note, 200, 2);
    setTimeout(() => {
      grow();
      f.vi.focus();
    }, 0);
    return h(
      "tr",
      { class: "editing" },
      h(
        "td",
        { colspan: "5" },
        h(
          "div",
          { class: "edit-grid" },
          field("Từ tiếng Anh", f.en, "c2"),
          field("Nghĩa tiếng Việt", f.vi, "c3"),
          field("Loại từ", f.pos, "c1"),
          field("Phiên âm", f.ipaCustom, "c2", "Để trống = lấy từ từ điển"),
          field("Cách đọc", f.reading, "c2"),
          h("div", { class: "field c2" }),
          field("Câu ví dụ", f.example, "c3"),
          field("Dịch câu ví dụ", f.exampleVi, "c3"),
          field("Ghi chú", f.note, "", "Ghi chú chỉ hiện sau khi bạn trả lời đúng. Enter để xuống dòng, Ctrl + Enter để lưu."),
          h(
            "div",
            { class: "actions" },
            h("span", { class: "grow" }, aiBtn, " ", msg),
            btn("Hủy", { kind: "subtle", onclick: onClose }),
            btn("Lưu", { kind: "primary", onclick: save })
          )
        )
      )
    );
  }

  // src/features/options/words.js
  var FILTERS = { all: () => true, learned: (w) => w.learned, learning: (w) => !w.learned };
  var tool = (name, title, onclick, extra = "") => h("button", { class: `ibtn sm ${extra}`, type: "button", title, "aria-label": title, onclick }, icon(name, 16));
  function createWords(ctx) {
    const { state, send, flag } = ctx;
    const speak = createSpeak(send);
    let filter = "all", query = "";
    let editing = null;
    const ipaOf = (w) => shownIpa(w, state.pronCache[wordKey(w.en)], state.settings.accent);
    function edit(id) {
      editing = id;
      renderList();
    }
    async function toggleLearned(w) {
      const r = await send({ type: "toggleLearned", id: w.id });
      if (r && r.ok) flag("success", r.learned ? "Đã đánh dấu thuộc" : "Đã chuyển về đang học");
    }
    async function remove(w) {
      if (!confirm(`Xóa từ “${w.en}”?`)) return;
      const r = await send({ type: "removeWord", id: w.id });
      if (r && r.ok) flag("success", "Đã xóa từ", w.en);
    }
    function row(w) {
      const speaker = h("button", { class: "spk sm", type: "button", title: "Nghe phát âm (nhấn lần nữa để nghe chậm)", "aria-label": "Nghe phát âm", onclick: () => speak(w.en, speaker) }, icon("speaker", 13));
      const pron = [ipaOf(w), w.reading ? `đọc: ${w.reading}` : ""].filter(Boolean).join(" · ");
      return h(
        "tr",
        { class: w.learned ? "learned" : "" },
        h(
          "td",
          {},
          h("div", { class: "en-line" }, speaker, h("span", { class: "en" }, w.en), w.pos ? lozenge(w.pos) : null),
          pron ? h("span", { class: "ipa" }, pron) : null,
          w.note ? h("div", { class: "note" }, w.note) : null
        ),
        h(
          "td",
          {},
          h("div", { class: "vi" }, w.vi),
          w.example ? h("div", { class: "ex" }, w.example) : null,
          w.example && w.exampleVi ? h("div", { class: "exvi" }, w.exampleVi) : null
        ),
        h("td", { class: "num" }, `${w.correct || 0} / ${w.wrong || 0}`),
        h("td", {}, w.learned ? lozenge("Đã thuộc", "success") : lozenge("Đang học", "info")),
        h(
          "td",
          { class: "act" },
          tool("edit", "Sửa", () => edit(w.id)),
          w.learned ? tool("undo", "Học lại", () => toggleLearned(w)) : tool("check", "Đánh dấu đã thuộc", () => toggleLearned(w)),
          tool("trash", "Xóa", () => remove(w), "danger")
        )
      );
    }
    function renderCounts() {
      const total = state.words.length, learned = state.words.filter((w) => w.learned).length;
      const show = { "#cTotal": total, "#cLearning": total - learned, "#cLearned": learned, "#tAll": total, "#tLearning": total - learned, "#tLearned": learned };
      for (const [sel, n] of Object.entries(show)) $(sel).textContent = n;
    }
    function renderList() {
      const q = fold(query);
      const list = state.words.filter((w) => FILTERS[filter](w) && (!q || fold(`${w.en} ${w.vi} ${w.note || ""}`).includes(q))).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      const any = state.words.length > 0;
      $("#empty").hidden = list.length > 0;
      $("#empty").replaceChildren(...list.length ? [] : [
        h("div", { class: "h3" }, any ? "Không có từ nào khớp" : "Chưa có từ nào"),
        h("div", {}, any ? "Thử tìm với từ khóa khác." : "Bôi đen một từ trên trang web → chuột phải → “Lưu vào Vocab Lock”.")
      ]);
      $("#tbody").replaceChildren(...list.map((w) => w.id === editing ? editorRow(ctx, w, () => edit(null)) : row(w)));
    }
    $("#search").addEventListener("input", (e) => {
      query = e.target.value;
      renderList();
    });
    $("#filter").addEventListener("click", (e) => {
      const tab = e.target.closest(".tab");
      if (!tab) return;
      filter = tab.dataset.f;
      for (const x of $$("#filter .tab")) x.classList.toggle("on", x === tab);
      renderList();
    });
    return {
      ipaOf,
      onData() {
        renderCounts();
        if (!editing) renderList();
      }
    };
  }

  // src/features/options/options.js
  function startRouter() {
    const items = $$(".nav-item"), pages = $$(".page");
    function show() {
      const wanted = location.hash.slice(1), page = items.some((n) => n.dataset.page === wanted) ? wanted : "words";
      for (const p of pages) p.hidden = p.id !== `page-${page}`;
      for (const n of items) n.classList.toggle("active", n.dataset.page === page);
      window.scrollTo(0, 0);
    }
    for (const n of items) n.addEventListener("click", () => {
      location.hash = n.dataset.page;
    });
    window.addEventListener("hashchange", show);
    $("#goBulk").addEventListener("click", () => {
      location.hash = "sync";
      setTimeout(() => {
        $("#bulk").focus();
        $("#bulkTitle").scrollIntoView({ block: "center" });
      }, 50);
    });
    show();
  }
  function createOptions({ client, browser, findVoice }) {
    drawIcons();
    startRouter();
    const flag = createFlags($("#flags"));
    const state = createState({ client, flag });
    const ctx = { client, send: client.send, state, flag, browser, findVoice };
    const words = createWords(ctx);
    createBackupPanel(ctx, words);
    state.start([words, createGeneral(ctx), createAi(ctx), createTranslate(ctx), createDub(ctx), createShortcuts(ctx), createBulkAdd(ctx)]);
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
      get: async (keys2) => store().get(keys2),
      set: async (patch) => store().set(patch),
      remove: async (keys2) => store().remove(keys2),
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

  // src/entries/options.js
  createOptions({ client: createChromeClient(), browser: chromeBrowser, findVoice: viVoice });
})();
