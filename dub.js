/* Vocab Lock – Thuyết minh tiếng Việt cho YouTube: nút trên trình phát, lịch đọc, âm lượng.
   Phụ đề Anh (yt-hook.js) -> đoạn đọc (dub-core.js) -> AI dịch (background, 'aiDubBatch') -> giọng vi-VN của Edge,
   hoặc máy chủ TTS của người dùng (dub-tts.js; lỗi thì giọng Edge đọc thay).
   Video không có phụ đề: S.ear (dub-listen.js) nghe tiếng video bằng Deepgram rồi thêm dần đoạn đọc vào S.units.
   Phụ đề Anh trên màn hình do dub-caption.js vẽ; đưa chuột vào một từ thì dừng video và mở hộp dịch nhanh của content.js. */
(() => {
  if (window.top !== window || window.__vlDub) return;
  window.__vlDub = true;

  // Dịch cuốn chiếu: mỗi lượt khoảng WINDOW giây lời thoại, xin lượt kế khi phần đã dịch chỉ còn LEAD giây phía trước
  const WINDOW = 60, LEAD = 40;
  const BATCH = 15;          // số đoạn tối đa một lượt (background.js cũng chỉ nhận chừng này)
  const HOLD_MAX = 8000;     // giữ hình chờ bản dịch tối đa (ms)
  const HOLD_MAX_EAR = 12000; // như trên, khi còn phải chờ Deepgram nghe
  const LEAD_TTS = 100;      // như LEAD, khi dùng máy chủ TTS: dịch phải đi trước phần tạo giọng (AHEAD của dub-tts.js)
  const FILL_MAX = 25000;    // dừng hình tạo dự trữ giọng tối đa (ms), rồi đọc tới đâu hay tới đó
  const HOLD_TEXT = { translate: 'Đang dịch…', listen: 'Đang nghe video…', voice: 'Đang tạo giọng đọc…', speech: '' };
  const LATE_MAX = 2;        // giọng trễ hình quá số giây này thì giữ hình
  const STALL = 7000;        // lượt dịch im quá số ms này mà sắp phải đọc thì xin lại ở lượt khác
  const AI_TRIES = 8;        // AI lỗi liên tiếp bấy nhiêu lần (khoảng 1 phút) mới tắt thuyết minh
  const DWELL = 180;         // chuột ở trên một từ bao lâu (ms) thì tra; lướt ngang qua thì không
  const LEAVE = 450;         // rời cả từ lẫn hộp dịch bao lâu (ms) thì phát tiếp
  const LABEL = 'Thuyết minh tiếng Việt (Vocab Lock)';
  const RUNNING = 'Đang thuyết minh tiếng Việt';
  const NOT_ENGLISH = 'Video này không nói tiếng Anh nên chưa thuyết minh được.';

  let S = null;              // phiên đang chạy
  let btn = null, langBtn = null, host = null, note = null, noteTimer = 0;

  const $ = (sel) => document.querySelector(sel);
  const player = () => document.getElementById('movie_player');
  const videoId = () => (location.pathname === '/watch' ? new URLSearchParams(location.search).get('v') || '' : '');
  const alive = () => { try { return !!chrome.runtime.id; } catch (e) { return false; } };
  const hookCmd = (o) => document.dispatchEvent(new CustomEvent('vl-dub-cmd', { detail: JSON.stringify(o) }));
  const nowMs = () => S.v.currentTime * 1000;
  const bg = (m) => new Promise((resolve) => {
    try { chrome.runtime.sendMessage(m, (r) => { void chrome.runtime.lastError; resolve(r || {}); }); } catch (e) { resolve({}); }
  });
  const setupBtn = (page) => ['Mở cài đặt AI', () => { bg({ type: 'openOptions', page }); say(''); }]; // page: 'dub' (AI dịch) | 'ai' (Deepgram)

  /* ---------- nút + dòng trạng thái ---------- */

  function el(tag, css, text) {
    const n = document.createElement(tag);
    if (css) n.style.cssText = css;
    if (text) n.textContent = text;
    return n;
  }

  /** Nút trên thanh điều khiển. draw: { box: khung, text: [[y, cỡ chữ, chữ]] } trong ô 24x24; đang bật thì có gạch đỏ bên dưới */
  function playerButton(cls, draw, onClick) {
    const b = el('button');
    b.className = `ytp-button ${cls}`;
    b.type = 'button';
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    const add = (tag, attrs, text) => {
      const n = document.createElementNS(NS, tag);
      for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
      if (text) n.textContent = text;
      svg.append(n);
      return n;
    };
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.style.cssText = 'display:block;margin:auto;width:24px;height:24px;pointer-events:none';
    const text = (y, size, t) => add('text', { x: '12', y, 'text-anchor': 'middle', fill: '#fff', 'font-size': size, 'font-weight': '700', 'font-family': 'Roboto, Arial, sans-serif' }, t);
    b.vlBox = add('path', { d: draw.box, fill: 'none', stroke: '#fff', 'stroke-width': '1.8', 'stroke-linejoin': 'round' });
    b.vlText = draw.text.map((a) => text(...a));
    b.vlBar = add('rect', { x: '4', y: '21.6', width: '16', height: '2.2', rx: '1.1', fill: '#f03' });
    b.append(svg);
    b.vlSvg = svg;
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      b.blur(); // để phím cách vẫn điều khiển video
      onClick();
    });
    return b;
  }

  // Bong bóng thoại có chữ VI: nhấp nháy khi đang chuẩn bị. Khung hai dòng EN / VI: phụ đề song ngữ
  const makeButton = () => playerButton('vl-dub-btn', { box: 'M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-7l-4 3.5V17H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z', text: [['13.7', '8.5', 'VI']] }, () => { if (S) stop(); else start(); });
  const makeLangButton = () => playerButton('vl-dub-lang', { box: 'M5 2.4h14a2 2 0 0 1 2 2v13.2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4.4a2 2 0 0 1 2-2z', text: [['10', '7.4', 'EN'], ['17.4', '7.4', 'VI']] }, toggleLang);

  function lightUp(b, on, bar, label) {
    b.setAttribute('aria-pressed', String(bar));
    b.vlBar.style.display = bar ? '' : 'none';
    b.vlBox.setAttribute('fill', on ? '#fff' : 'none');
    for (const t of b.vlText) t.setAttribute('fill', on ? '#0f0f0f' : '#fff');
    if (b.title !== label) { b.title = label; b.setAttribute('aria-label', label); }
  }

  function paintButton() {
    if (!btn || !langBtn) return;
    const st = !S ? 'off' : S.ready ? 'on' : 'loading';
    btn.dataset.state = st;
    lightUp(btn, st === 'on', st !== 'off', LABEL);
    const both = !!S && S.cfg.dubCapLang !== 'en';
    langBtn.style.display = st === 'on' ? '' : 'none'; // phụ đề của Vocab Lock chỉ có khi đang thuyết minh
    lightUp(langBtn, both, both, both ? 'Phụ đề song ngữ đang bật, bấm để chỉ hiện tiếng Anh (Vocab Lock)' : 'Bật phụ đề song ngữ Anh – Việt (Vocab Lock)');
    if (btn.vlPulse) { btn.vlPulse.cancel(); btn.vlPulse = null; }
    if (st === 'loading') btn.vlPulse = btn.vlSvg.animate({ opacity: [1, 0.3, 1] }, { duration: 1100, iterations: Infinity });
  }

  function attachButton() {
    if (!alive()) return;
    if (!videoId()) return;
    if (btn && btn.isConnected && langBtn.isConnected) return;
    const cc = $('#movie_player .ytp-subtitles-button');
    const bar = cc ? cc.parentNode : $('#movie_player .ytp-right-controls');
    if (!bar) return;
    if (!btn) { btn = makeButton(); langBtn = makeLangButton(); }
    bar.insertBefore(btn, cc || bar.firstChild);
    bar.insertBefore(langBtn, btn); // bên trái, để nút VI không xê dịch dưới con trỏ khi nút này hiện ra
    paintButton();
  }

  /** Dòng trạng thái luôn nằm trên phụ đề */
  function placeNote() {
    if (host) host.style.bottom = `${Math.max(136, S && S.cap ? Math.ceil(S.cap.top) + 12 : 0)}px`;
  }

  /** Dòng trạng thái phía trên nút VI. text rỗng = ẩn. buttons: [[nhãn, hàm]] */
  function say(text, { ms = 0, buttons = [] } = {}) {
    clearTimeout(noteTimer);
    if (!text) { if (host) host.style.display = 'none'; return; }
    const p = player();
    if (!p) return;
    if (!host) {
      host = el('vl-dub', 'position:absolute;right:16px;bottom:136px;z-index:60;display:none;max-width:min(420px,80%)');
      const root = host.attachShadow({ mode: 'closed' });
      note = el('div', 'font:500 14px/1.45 Roboto,Arial,sans-serif;color:#fff;background:rgba(33,33,33,.96);border:1px solid rgba(255,255,255,.28);border-radius:10px;padding:9px 13px;display:flex;gap:12px;align-items:center;box-shadow:0 2px 10px rgba(0,0,0,.35)');
      note.setAttribute('role', 'status');
      root.append(note);
      for (const t of ['click', 'dblclick', 'mousedown', 'pointerdown']) host.addEventListener(t, (e) => e.stopPropagation());
    }
    if (host.parentNode !== p) p.append(host);
    note.replaceChildren(el('span', '', text));
    buttons.forEach(([label, fn], i) => {
      const b = el('button', `font:inherit;border:0;border-radius:16px;padding:5px 12px;cursor:pointer;white-space:nowrap;${i ? 'color:#fff;background:rgba(255,255,255,.18)' : 'color:#0f0f0f;background:#fff'}`, label);
      b.type = 'button';
      b.addEventListener('click', fn);
      note.append(b);
    });
    placeNote();
    host.style.display = 'block';
    if (ms) noteTimer = setTimeout(() => say(''), ms);
  }

  /* ---------- bật / tắt ---------- */

  function loadCaptions(vid) {
    return new Promise((resolve) => {
      const done = (r) => { clearTimeout(timer); document.removeEventListener('vl-dub-data', on); resolve(r); };
      const on = (e) => {
        let m = null;
        try { if (String(e.detail).length < 6e6) m = JSON.parse(e.detail); } catch (err) { return; }
        if (m && m.videoId === vid) done(m);
      };
      const timer = setTimeout(() => done({ status: 'timeout' }), 16000);
      document.addEventListener('vl-dub-data', on);
      hookCmd({ cmd: 'load', videoId: vid });
    });
  }

  const ask = (text, yes, no) => new Promise((resolve) => say(text, { buttons: [[yes, () => { say(''); resolve(true); }], [no, () => resolve(false)]] }));

  /** Tắt vì lỗi. Dòng báo ở lại tới khi người xem đóng, vì lúc đó mắt họ đang ở chỗ khác. settings: trang cài đặt cần mở */
  function failWith(text, { settings = '', retry = false } = {}) {
    stop();
    say(text, { buttons: [...(settings ? [setupBtn(settings)] : []), ...(retry ? [['Bật lại', start]] : []), ['Đóng', () => say('')]] });
  }

  async function start() {
    const v = $('#movie_player video'), vid = videoId();
    if (!v || !vid || S) return;
    const me = S = {
      vid, v, ear: null, cap: null, peek: null, rest: null, ready: false, units: [], vi: new Map(), asked: new Map(), retried: new Set(), dead: new Set(), streams: new Set(),
      next: 0, cur: null, hold: '', holdAt: 0, fill: true, open: false, ad: false, locked: false, first: true, noHold: false, selfPlay: false,
      base: v.volume, setVol: v.volume, rate: v.playbackRate, setRate: v.playbackRate,
      cps: VLDUB.CPS, lag: 0.6, fails: 0, aiFails: 0, aiErr: '', batch: BATCH, told: false, waitUntil: 0, title: '', channel: '', cfg: VL.normSettings(), voice: null, tts: null, ttsRev: 0, timer: 0
    };
    paintButton();
    say('Đang lấy phụ đề tiếng Anh…');
    let d;
    try { d = await VL.getAll(); } catch (e) { d = null; }
    if (S !== me) return;
    if (!d) return failWith('Extension vừa cập nhật. Tải lại trang rồi thử lại nhé.');
    me.cfg = d.settings;
    me.locked = !!d.pendingQuiz;
    if (!d.caps.llm && !d.caps.dubLlm) return failWith('Cần cấu hình AI để dịch lời thoại.', { settings: 'dub' });
    const own = me.cfg.dubVoice === 'tts' && d.caps.tts;
    const [voice, cap] = await Promise.all([VL.viVoice(me.cfg.dubEdgeVoice, own ? 800 : 3000), loadCaptions(vid)]);
    if (S !== me) return;
    if (!voice && !own) return failWith('Trình duyệt này không có giọng đọc tiếng Việt. Hãy mở video bằng Microsoft Edge, hoặc đặt máy chủ TTS riêng trong cài đặt.', { settings: 'dub' });
    if (cap.live) return failWith('Chưa hỗ trợ thuyết minh cho video phát trực tiếp.');
    if (cap.status === 'no-english' && cap.asr) return failWith(NOT_ENGLISH);
    if (cap.status === 'no-captions' || cap.status === 'no-english') {
      if (!d.caps.deepgram) return failWith('Video này không có phụ đề tiếng Anh. Nhập key Deepgram thì Vocab Lock nghe được tiếng của video.', { settings: 'ai' });
      const heard = await bg({ type: 'dubHeard', videoId: vid });
      if (S !== me) return;
      const saved = heard.regions || [];
      if (!saved.length && !(await ask('Video này không có phụ đề tiếng Anh. Cho Deepgram nghe tiếng video để dịch? Khoảng 0,3 USD cho mỗi giờ video, trừ vào tài khoản Deepgram của bạn.', 'Nghe video', 'Thôi'))) {
        if (S === me) stop();
        return;
      }
      if (S !== me) return;
      me.ear = VLEAR.create({
        videoId: vid, v, saved,
        onUnits: (units) => { if (S === me) grow(units); },
        onFail: (code, error) => {
          if (S !== me) return;
          if (code === 'not-english') failWith(NOT_ENGLISH);
          else failWith(error || 'Không nghe được tiếng của video.', { settings: code === 'auth' || code === 'no-key' || code === 'credit' ? 'ai' : '' });
        }
      });
    } else {
      if (cap.status !== 'ok') return failWith('Không lấy được phụ đề. Tải lại trang rồi thử lại nhé.', { retry: true });
      me.units = VLDUB.buildUnits(VLDUB.parseJson3(cap.body));
      if (!me.units.length) return failWith('Phụ đề của video này không có lời thoại để đọc.');
    }

    me.voice = voice;
    me.caps = d.caps;
    pickVoice();
    me.title = String(cap.title || '').slice(0, 200);
    me.channel = String(cap.channel || '').slice(0, 100);
    me.ready = true;
    paintButton();
    openCaptions();
    say(v.paused ? 'Đã bật thuyết minh tiếng Việt. Bấm phát video để nghe.' : RUNNING, { ms: 4000 });
    for (const [type, fn] of Object.entries(ON)) v.addEventListener(type, fn);
    me.next = VLDUB.locate(me.units, nowMs());
    if (!inAd()) duck();
    me.timer = setInterval(() => { tick(); paintCaption(); }, 80);
    tick();
  }

  function stop() {
    const me = S;
    if (!me) return;
    cancelSpeech();
    closeCaptions();
    S = null;
    clearInterval(me.timer);
    for (const st of me.streams) st.drop();
    if (me.ear) me.ear.stop();
    if (me.tts) me.tts.stop();
    for (const [type, fn] of Object.entries(ON)) me.v.removeEventListener(type, fn);
    try {
      if (Math.abs(me.v.playbackRate - me.setRate) < 0.005) me.v.playbackRate = me.rate;
      if (Math.abs(me.v.volume - me.setVol) < 0.005) me.v.volume = me.base;
      if ((me.hold || (me.peek && me.peek.resume)) && me.vid === videoId()) me.v.play().catch(() => {});
    } catch (e) { /* video đã bị gỡ */ }
    hookCmd({ cmd: 'restoreCc' });
    say('');
    paintButton();
  }

  /** Dùng máy chủ TTS hay giọng Edge, theo cài đặt hiện tại. Đổi cấu hình giữa chừng thì bỏ âm thanh cũ */
  function pickVoice() {
    const me = S, rev = me.cfg.dubVoice === 'tts' && me.caps.tts ? me.caps.ttsRev || 1 : 0;
    if (rev === me.ttsRev) return;
    if (me.tts) me.tts.stop();
    if (me.rest && me.rest.clip) me.rest = null;
    me.ttsRev = rev;
    me.tts = !rev ? null : VLTTS.create({
      onReady() { if (S === me && me.hold === 'voice') tick(); },
      onTrouble(error, off) {
        if (S !== me || !me.voice || (me.ttsTold && !off)) return; // không có giọng Edge đọc thay: tick() tự báo khi tới câu cần đọc
        me.ttsTold = true; // hết lượt theo phút thì cứ lặp lại, báo một lần là đủ
        say(`${error} ${off ? 'Đang đọc bằng giọng Edge.' : 'Tạm đọc bằng giọng Edge, lát nữa thử lại.'}`, { ms: 8000, buttons: [setupBtn('dub')] });
      }
    });
  }

  /* ---------- video không có phụ đề: lời nghe được thêm dần ---------- */

  /** Danh sách đoạn vừa dài ra: giữ nguyên vị trí đang đọc */
  function grow(units) {
    const mark = S.next ? S.units[S.next - 1].s : -1;
    S.units = units;
    const i = units.findIndex((u) => u.s > mark);
    S.next = i < 0 ? units.length : i;
  }

  /* ---------- phụ đề tiếng Anh trên màn hình, đưa chuột vào từ để tra ---------- */

  let dwell = 0;

  function openCaptions() {
    const css = el('style', '', '#movie_player .ytp-caption-window-container{display:none!important}');
    css.id = 'vl-dub-css';
    document.head.append(css); // phụ đề của YouTube vẫn bật bên dưới, chỉ không vẽ ra
    S.cap = VLCAP.create({
      player: player(),
      onWord(w, now) { clearTimeout(dwell); dwell = setTimeout(() => peek(w), now ? 0 : DWELL); },
      onLeave() { clearTimeout(dwell); },
      onSize: placeNote
    });
    S.cap.style(S.cfg);
    document.addEventListener('mousemove', onMove, true);
    document.documentElement.addEventListener('mouseleave', onMove);
  }

  function closeCaptions() {
    clearTimeout(dwell);
    document.removeEventListener('mousemove', onMove, true);
    document.documentElement.removeEventListener('mouseleave', onMove);
    if (S.peek) VLUI.close();
    if (S.cap) S.cap.remove();
    S.cap = null;
    const css = $('#vl-dub-css');
    if (css) css.remove();
  }

  /** Người xem tắt phụ đề bằng nút CC của YouTube thì phụ đề ở đây ẩn theo */
  function ccOff() {
    const cc = $('#movie_player .ytp-subtitles-button');
    return !S.ear && !!cc && cc.getAttribute('aria-pressed') === 'false';
  }

  /** Bật / tắt dòng tiếng Việt. Ghi vào cài đặt nên video sau và trang cài đặt cũng theo */
  function toggleLang() {
    if (!S || !alive()) return;
    const dubCapLang = S.cfg.dubCapLang === 'en' ? 'both' : 'en';
    S.cfg = { ...S.cfg, dubCapLang };
    if (S.cap) S.cap.style(S.cfg);
    paintButton();
    paintCaption();
    if (ccOff()) say('Phụ đề đang tắt, bấm nút CC để hiện.', { ms: 4000 });
    chrome.storage.local.get('settings').then((d) => chrome.storage.local.set({ settings: { ...VL.normSettings(d.settings), dubCapLang } })).catch(() => {});
  }

  function paintCaption() {
    if (!S || !S.cap || S.peek) return; // đang tra từ: giữ nguyên dòng
    const cap = ccOff() || inAd() ? null : VLDUB.captionAt(S.units, nowMs());
    S.cap.show(cap, cap && S.cfg.dubCapLang !== 'en' ? VLDUB.viAt(cap, S.vi.get(cap.unit.id)) : '');
  }

  /** Chuột đang ở đâu so với từ đang tra và hộp dịch */
  function onMove(e) {
    if (!S || !S.peek) return;
    const path = e.type === 'mousemove' ? e.composedPath() : [];
    const near = path.includes(S.cap.host) || (VLUI.host && path.includes(VLUI.host));
    S.peek.out = near ? 0 : S.peek.out || Date.now();
  }

  /** Tra một từ trong phụ đề: dừng video, ngưng giọng Việt, mở hộp dịch nhanh */
  function peek(w) {
    if (!S || !S.cap || S.locked || !w.isConnected || inAd() || VLUI.mode === 'more') return;
    const word = VLDUB.bareWord(w.textContent), cap = VLDUB.captionAt(S.units, nowMs());
    if (!word || (S.peek && S.peek.w === w && VLUI.mode)) return;
    if (!S.peek) {
      S.peek = { w, resume: !S.v.paused, out: 0, gone: 0 };
      keepRest();
      if (S.peek.resume) S.v.pause();
    }
    Object.assign(S.peek, { w, out: 0, gone: 0 });
    S.cap.look(w);
    VLUI.quick(word, cap ? cap.unit.en : '', S.cap.rect(w));
  }

  /** Đã tra xong chưa: rời chuột khỏi từ và hộp dịch, hoặc tự đóng hộp. Đang xem Chi tiết / lưu từ thì cứ chờ */
  function peekDone() {
    const p = S.peek, mode = VLUI.mode, now = Date.now();
    if (mode) p.gone = 0; else p.gone = p.gone || now;
    if (mode === 'more') return false;
    if (mode ? !p.out || now - p.out < LEAVE : now - p.gone < 200) return false; // giữa hai hộp có một thoáng chưa có gì mở
    endPeek();
    return true;
  }

  function endPeek() {
    const p = S.peek;
    S.peek = null;
    VLUI.close();
    S.cap.look(null);
    if (S.hold) S.holdAt = Date.now();
    else if (p.resume && S.v.paused) playOn();
  }

  /* ---------- âm lượng, tốc độ, giữ hình ---------- */

  const inAd = () => { const p = player(); return !!p && p.classList.contains('ad-showing'); };
  function setVolume(x) { S.v.volume = Math.min(1, Math.max(0, x)); S.setVol = S.v.volume; }
  const duck = () => setVolume(S.base * (S.cfg.dubOrigVolume / 100));
  const unduck = () => setVolume(S.base);
  function setRate(x) { if (Math.abs(S.v.playbackRate - x) > 0.004) S.v.playbackRate = x; S.setRate = S.v.playbackRate; }

  function hold(why) {
    if (S.hold) { S.hold = why; return; }
    S.hold = why;
    S.holdAt = Date.now();
    S.selfPlay = false;
    S.v.pause();
    if (HOLD_TEXT[why]) say(HOLD_TEXT[why]);
  }
  /** Chưa có gì để đọc ở chỗ này: giữ hình chờ, lâu quá thì phát tiếng gốc */
  function wait(why) {
    if (S.open) return;
    if (!S.hold) return hold(why);
    if (S.hold !== why) { S.hold = why; if (why === 'voice') S.holdAt = Date.now(); say(HOLD_TEXT[why]); }
    // Chờ giọng: tick() và S.tts.stuck lo chuyện chờ quá lâu
    if (why !== 'voice' && Date.now() - S.holdAt > (S.ear ? HOLD_MAX_EAR : HOLD_MAX)) { S.hold = ''; openOriginal(); playOn(); }
  }
  /** Tự phát tiếp: đánh dấu để sự kiện 'play' không bị hiểu là người xem bấm (sẽ làm nhảy mất đoạn) */
  function playOn() {
    S.selfPlay = true;
    S.v.play().catch(() => {});
  }
  function release() {
    if (!S.hold || S.locked) return;
    S.hold = '';
    if (!S.open) say(''); // đang phát tiếng gốc thì giữ dòng lý do
    playOn();
  }

  const lead = () => (S.tts ? LEAD_TTS : LEAD);

  /**
   * Có cần dừng để tạo dự trữ giọng không. Máy chủ chậm hơn người nói thì đọc ngay sẽ hụt sau mỗi câu,
   * nên gom lại chờ một lần cho đủ. Chỉ xét lúc bắt đầu đọc, sau khi tua, và khi đã phải dừng vì hụt.
   */
  function filling(t) {
    if (S.hold !== 'voice' && !S.fill) return false;
    const held = S.hold === 'voice' ? Date.now() - S.holdAt : 0, left = Math.min(FILL_MAX - held, S.tts.short(S.units, S.next, S.vi, t, S.dead, S.rate));
    if (left <= 300 || S.tts.stuck || S.tts.resting || S.tts.off || S.noHold) return S.fill = false;
    const sec = Math.ceil(left / 1000);
    wait('voice');
    if (S.fillSec !== sec) say(`Đang tạo sẵn giọng đọc, còn khoảng ${S.fillSec = sec} giây…`);
    return true;
  }

  const ON = {
    pause() { if (S && !S.hold && !S.ad && S.v.paused && !S.v.ended) keepRest(); },
    play() {
      if (!S || S.ad || S.v.paused) return; // vừa phát đã bị dừng lại ngay để chờ: sự kiện tới muộn, không phải người xem bấm
      if (S.selfPlay) { S.selfPlay = false; return; }
      if (S.peek) { S.peek.resume = false; endPeek(); } // đang tra từ mà người xem bấm phát: thôi tra
      if (S.aiFails >= AI_TRIES) S.aiFails = 0; // dừng một lúc rồi xem tiếp: cho AI cơ hội mới
      if (S.hold) { // người xem tự bấm phát trong lúc mình giữ hình: tôn trọng, không giữ nữa
        if (S.hold !== 'speech') openOriginal();
        S.hold = '';
        S.noHold = true;
      }
    },
    seeking() {
      if (!S || S.ad || inAd()) return;
      if (S.peek) endPeek();
      const held = S.hold;
      cancelSpeech();
      S.hold = '';
      S.rest = null;
      S.fill = true;
      S.next = VLDUB.locate(S.units, nowMs());
      if (S.open) { S.open = false; duck(); }
      say('');
      // Bỏ các lô đang dịch cho đoạn không còn cần
      const a = nowMs() - 5000, z = nowMs() + (lead() + WINDOW) * 1000;
      for (const st of [...S.streams]) if (!st.units.some((u) => u.s >= a && u.s <= z)) st.drop();
      if (held && !S.locked) playOn();
    },
    volumechange() {
      if (!S || S.ad || inAd()) return;
      if (S.v.muted) cancelSpeech();
      if (Math.abs(S.v.volume - S.setVol) < 0.004) return;
      S.base = S.v.volume; // người xem vừa chỉnh: lấy làm mức gốc mới
      if (S.cur && S.cur.audio) S.cur.audio.volume = voiceVol();
      if (!S.open) duck(); else S.setVol = S.v.volume;
    },
    ratechange() {
      if (!S || S.ad || Math.abs(S.v.playbackRate - S.setRate) < 0.005) return;
      S.rate = S.setRate = S.v.playbackRate;
    }
  };

  /** Tạm phát tiếng gốc đủ to, luôn kèm lý do; có câu đọc được thì tự quay lại thuyết minh */
  function openOriginal(why = S.aiFails ? `${S.aiErr} Đang tự thử lại…` : 'Dịch chưa kịp, đang phát tiếng gốc…') {
    S.open = true;
    unduck();
    say(why, { buttons: S.aiFails ? [setupBtn('dub')] : [] });
  }

  /* ---------- vòng lặp chính ---------- */

  function tick() {
    if (!S || !S.ready) return;
    if (!alive() || videoId() !== S.vid || !S.v.isConnected) return stop();
    if (inAd()) {
      if (!S.ad) { S.ad = true; cancelSpeech(); S.rest = null; S.hold = ''; say(''); unduck(); setRate(S.rate); }
      return;
    }
    if (S.ad) {
      S.ad = false;
      S.base = S.v.volume;
      duck();
      S.next = VLDUB.locate(S.units, nowMs());
    }
    if (S.locked) return;
    if (S.peek && !peekDone()) return pump();
    if (S.v.paused && !S.hold) return pump(); // người xem dừng: vẫn dịch cho đủ phần phía trước
    if (S.v.seeking) return;
    const t = nowMs(), me = S;
    if (S.ear && !S.v.muted) { S.ear.step(t); if (S !== me) return; }
    pump();

    if (S.cur) {
      const nx = S.units[S.next];
      if (nx && !S.hold && !S.noHold && t > nx.s + LATE_MAX * 1000 * S.rate) hold('speech');
      return;
    }
    if (S.rest) { // vừa phát tiếp: đọc nốt câu đang dở
      const r = S.rest;
      S.rest = null;
      if (Math.abs(t - r.t) < 1500 && !S.v.muted) return r.clip ? speakClip(r.u, r.vi, t, r.clip, { from: r.t, pos: r.pos }) : speak(r.u, r.vi, t, { from: r.t });
      S.next = VLDUB.locate(S.units, t);
    }
    if (S.hold === 'speech') release();
    const u = S.units[S.next];
    if (S.ear && !S.v.muted && !(u && u.s <= t) && !S.ear.ready(t)) {
      if (S.ear.dry > 20000) return failWith('Không lấy được tiếng của video này. Tải lại trang rồi thử lại nhé.');
      return wait('listen');
    }
    if (!u) { if (S.hold) release(); return; }
    if (S.hold && !S.v.muted && !S.vi.has(u.id) && !S.dead.has(u.id) && u.s - t < 4000) return wait('translate'); // sắp phải chờ dịch, giữ luôn cho khỏi giật
    const made = S.tts ? S.tts.status(u.id) : 'no'; // âm thanh từ máy chủ TTS của câu này
    if (made === 'ok' && !S.v.muted && !S.open && t >= u.s - 60 && filling(t)) return;
    if (t < u.s - (made === 'ok' ? 0.05 : Math.min(1, S.lag)) * 1000 * S.rate) { if (S.hold) release(); return; } // gọi sớm để bù lúc Edge tải giọng
    if (S.v.muted) { if (S.hold) release(); if (t > u.s) S.next++; return; }
    if (S.dead.has(u.id)) { openOriginal('Có câu AI không dịch được, tạm phát tiếng gốc…'); S.next++; return; }
    const vi = S.vi.get(u.id);
    if (!vi) {
      if (S.aiFails >= AI_TRIES) return failWith(S.aiErr, { retry: true }); // đã đọc hết phần dịch xong mà AI vẫn lỗi
      if (S.open) { if (t > u.s + u.d * 500) S.next++; return; }
      if (S.hold || t >= u.s - 60) wait('translate');
      return;
    }
    const slow = made === 'soon' && (S.tts.resting || S.tts.stuck); // máy chủ đang nghỉ hoặc đứng: giọng Edge đọc thay, không có thì tiếng gốc
    if (made === 'soon' && !(S.voice && slow)) {
      if (S.open) { if (t > u.s + u.d * 500) S.next++; return; }
      if (slow) { openOriginal('Máy chủ TTS chưa trả lời, tạm phát tiếng gốc…'); if (S.hold) release(); return; }
      if ((S.hold || t >= u.s - 60) && !filling(t)) wait('voice');
      return;
    }
    if (made === 'no' && !S.voice) {
      if (S.tts.off) return failWith(S.tts.off, { settings: 'dub', retry: true });
      openOriginal('Máy chủ TTS đang lỗi, tạm phát tiếng gốc…');
      if (S.hold) release();
      S.next++;
      return;
    }
    if (S.open) { S.open = false; duck(); say(''); }
    if (S.hold) release();
    if (made === 'ok') speakClip(u, vi, t, S.tts.clip(u.id)); else speak(u, vi, t);
  }

  /* ---------- đọc ---------- */

  const voiceVol = () => Math.min(1, S.base * 2);

  /** Ngắt tiếng của câu đang đọc, giọng Edge hay âm thanh tạo sẵn */
  function hush(cur) {
    if (!cur.audio) return speechSynthesis.cancel();
    cur.audio.pause();
    cur.audio.removeAttribute('src');
  }

  /** Phát câu đã tạo sẵn ở máy chủ TTS. pos: đọc nốt từ giây thứ mấy của âm thanh */
  function speakClip(u, vi, t, clip, { from = u.s, pos = clip.a } = {}) {
    S.next = S.units.indexOf(u) + 1;
    const nx = S.units[S.next], rate = S.rate;
    const win = ((nx ? nx.s : u.s + u.d * 1000) - from) / 1000;
    const plan = VLDUB.planSpeech({ need: clip.z - pos, gap: 0.2, win, rate, late: (t - from) / 1000 / rate, maxRate: S.cfg.dubMaxRate });
    const audio = new Audio(clip.url);
    audio.defaultPlaybackRate = audio.playbackRate = plan.voice; // trình duyệt giữ nguyên cao độ khi đổi tốc độ
    audio.volume = voiceVol();
    audio.currentTime = pos;
    const cur = S.cur = { u, vi, clip, audio, timers: [] };
    S.noHold = false;
    setRate(plan.video);
    const later = (fn, ms) => cur.timers.push(setTimeout(() => { if (S && S.cur === cur) fn(); }, ms));
    const done = (ok) => {
      if (!S || S.cur !== cur) return;
      cur.timers.forEach(clearTimeout);
      S.cur = null;
      hush(cur);
      setRate(S.rate);
      if (ok) { S.fails = 0; return tick(); }
      if (S.voice) return speak(u, vi, nowMs(), { from }); // âm thanh không phát được: giọng Edge đọc thay
      openOriginal('Có câu không phát được, tạm phát tiếng gốc…');
      tick();
    };
    audio.onplaying = () => {
      if (cur.started || !S || S.cur !== cur) return;
      cur.started = performance.now();
      if (!S.told) { S.told = true; say(RUNNING, { ms: 4000 }); }
      later(() => done(true), ((clip.z - pos) / plan.voice) * 1000); // phần sau đó là khoảng lặng
    };
    audio.onended = () => done(true);
    audio.onerror = () => done(false);
    later(() => { if (!cur.started) done(false); }, 4000);
    audio.play().catch((e) => {
      if (!S || S.cur !== cur) return;
      if (e && e.name === 'NotAllowedError') return failWith('Trình duyệt chưa cho phát tiếng. Bấm vào video một lần rồi bật lại nhé.');
      done(false);
    });
  }

  /** from: mốc video (ms) mà phần chữ này bắt đầu, khác đầu đoạn khi đọc nốt câu dở */
  function speak(u, vi, t, { tries = 0, from = u.s } = {}) {
    S.next = S.units.indexOf(u) + 1;
    const nx = S.units[S.next], rate = S.rate;
    const win = ((nx ? nx.s : u.s + u.d * 1000) - from) / 1000;
    const plan = VLDUB.planSpeech({ vi, win, rate, late: (t - from) / 1000 / rate, cps: S.cps, maxRate: S.cfg.dubMaxRate });
    const utt = new SpeechSynthesisUtterance(vi);
    utt.voice = S.voice;
    utt.lang = 'vi-VN';
    utt.rate = plan.voice;
    utt.volume = voiceVol();
    const cur = S.cur = { u, vi, utt, rate: plan.voice, at: performance.now(), started: 0, b0: 0, b1: 0, ch: 0, timers: [] }; // giữ utt để trình duyệt không dọn mất
    S.noHold = false;
    setRate(plan.video);
    const mine = () => S && S.cur === cur;
    const later = (fn, ms) => cur.timers.push(setTimeout(() => { if (mine()) fn(); }, ms));
    const last = VLDUB.lastWordAt(vi);

    const finish = (ok) => {
      if (!mine()) return;
      cur.timers.forEach(clearTimeout);
      S.cur = null;
      speechSynthesis.cancel(); // tiếng đã dứt nhưng Edge báo 'end' trễ khoảng 1 giây: cắt luôn để đọc câu kế
      if (ok) {
        S.fails = 0;
        const sec = ((cur.b1 - cur.b0) / 1000) * cur.rate - VLDUB.innerStops(vi) * VLDUB.PAUSE;
        if (cur.ch > 30 && sec > 1.2) S.cps = Math.min(20, Math.max(11, S.cps * 0.8 + (cur.ch / sec) * 0.2));
      }
      setRate(S.rate);
      tick();
    };
    const broken = (code) => {
      if (!mine()) return;
      cur.timers.forEach(clearTimeout);
      S.cur = null;
      speechSynthesis.cancel();
      if (cur.slow) say('');
      if (code === 'not-allowed') return failWith('Trình duyệt chưa cho phát tiếng. Bấm vào video một lần rồi bật lại nhé.');
      if (!tries && !cur.b1) return speak(u, vi, nowMs(), { tries: 1, from });
      if (++S.fails >= 3) return failWith('Mất kết nối giọng đọc của Edge. Kiểm tra mạng rồi bật lại nhé.', { retry: true });
      setRate(S.rate);
      openOriginal('Giọng đọc của Edge đang trục trặc, tạm phát tiếng gốc…');
      tick();
    };

    utt.onstart = () => {
      if (!mine() || cur.started) return;
      cur.started = performance.now();
      if (!S.told) { S.told = true; say(RUNNING, { ms: 4000 }); } else if (cur.slow) say('');
      S.lag = S.lag * 0.7 + Math.min(1.5, (cur.started - cur.at) / 1000) * 0.3;
      const est = (vi.length / S.cps + (VLDUB.innerStops(vi) + 1) * VLDUB.PAUSE) / cur.rate;
      later(() => finish(true), est * 2200 + 4000); // phòng khi trình duyệt không báo gì nữa
    };
    utt.onboundary = (e) => {
      if (!mine()) return;
      cur.b1 = performance.now();
      if (!cur.b0) cur.b0 = cur.b1;
      cur.ch = e.charIndex;
      if (e.charIndex >= last && !cur.tail) {
        cur.tail = true;
        later(() => finish(true), ((vi.length - last) / S.cps / cur.rate) * 1000 + 180);
      }
    };
    utt.onend = () => finish(true);
    utt.onerror = (e) => broken(e.error);
    later(() => { if (!cur.started) { cur.slow = true; say('Đang chờ giọng đọc của Edge…'); } }, 2500);
    later(() => { if (!cur.started) broken('timeout'); }, 6000);
    speechSynthesis.speak(utt);
  }

  function cancelSpeech() {
    const cur = S && S.cur;
    if (!cur) return;
    S.cur = null;
    cur.timers.forEach(clearTimeout);
    hush(cur);
    if (cur.slow && !cur.started) say('');
    setRate(S.rate);
  }

  /** Dừng giữa câu: ngưng đọc nhưng nhớ phần chưa đọc để phát tiếp thì đọc nốt */
  function keepRest() {
    const cur = S && S.cur;
    if (!cur) return;
    if (cur.audio) {
      const pos = Math.max(cur.clip.a, cur.audio.currentTime - 0.25); // lùi một chút cho khỏi cụt chữ
      S.rest = cur.clip.z - pos < 0.5 ? null : { u: cur.u, vi: cur.vi, t: nowMs(), clip: cur.clip, pos };
    } else S.rest = cur.tail ? null : { u: cur.u, vi: cur.vi.slice(cur.ch), t: nowMs() };
    cancelSpeech();
  }

  /* ---------- dịch trước ---------- */

  /** Số lượt dịch còn đang chạy tốt. Lượt đứng im mà sắp phải đọc: nhả các đoạn còn thiếu cho lượt khác xin lại (lượt cũ trả lời thì vẫn nhận) */
  function busy() {
    const soon = nowMs() + 30000;
    let n = 0;
    for (const st of S.streams) {
      if (!st.slow && Date.now() - st.at > STALL && st.units.some((u) => !S.vi.has(u.id) && u.s < soon)) {
        st.slow = true;
        for (const u of st.units) if (S.asked.get(u.id) === st) S.asked.delete(u.id);
      }
      if (!st.slow) n++;
    }
    return n;
  }

  function pump() {
    if (S.tts && !S.v.muted) S.tts.feed(S.units, S.next, S.vi, nowMs(), S.dead, S.open);
    if (busy() >= 2 || S.streams.size >= 4 || S.aiFails >= AI_TRIES || Date.now() < S.waitUntil) return;
    const sec = 1000 * Math.max(1, S.rate);
    const lacks = (u) => !S.vi.has(u.id) && !S.asked.has(u.id) && !S.dead.has(u.id);
    let i = S.next;
    while (i < S.units.length && !lacks(S.units[i])) i++;
    const from = S.units[i];
    if (!from || from.s > nowMs() + lead() * sec) return;
    // Các đoạn liền nhau trong một cửa sổ; lượt đầu tiên ngắn để có tiếng sớm, lượt kế được xin ngay sau đó
    const todo = [], most = Math.min(S.batch, S.first ? 4 : BATCH);
    while (i < S.units.length && todo.length < most && S.units[i].s < from.s + WINDOW * sec && lacks(S.units[i])) todo.push(S.units[i++]);
    S.first = false;
    runBatch(todo);
  }

  function runBatch(units) {
    const me = S;
    const st = { units, port: null, over: false, at: Date.now(), slow: false, got: false };
    const close = () => {
      if (st.over) return false;
      st.over = true;
      me.streams.delete(st);
      for (const u of units) if (!me.vi.has(u.id) && me.asked.get(u.id) === st) me.asked.delete(u.id);
      try { st.port && st.port.disconnect(); } catch (e) { /* cổng đã đóng */ }
      return true;
    };
    st.drop = close;
    const take = (rows) => {
      if (!Array.isArray(rows)) return;
      st.at = Date.now();
      st.got = true;
      for (const r of rows) if (r && typeof r.vi === 'string' && r.vi && !me.vi.has(r.id) && units.some((u) => u.id === r.id)) me.vi.set(r.id, r.vi.slice(0, 1000));
      for (const x of [...me.streams]) if (x.slow && x.units.every((u) => me.vi.has(u.id))) x.drop(); // lượt khác đã trả đủ
      if (S === me) tick();
    };
    const done = (r) => {
      if (!close() || S !== me) return;
      if (r && r.ok) {
        me.aiFails = 0;
        me.batch = BATCH;
        take(r.t);
        for (const u of units) {
          if (me.vi.has(u.id) || me.asked.has(u.id)) continue; // còn trong asked: lượt khác đang xin lại
          if (me.retried.has(u.id)) me.dead.add(u.id); else me.retried.add(u.id); // thiếu thì xin lại đúng 1 lần
        }
        if (S === me) tick();
        return;
      }
      const code = r && r.code;
      if (code === 'auth' || code === 'no-key' || code === 'notfound') return failWith((r && r.error) || 'Không gọi được AI.', { settings: 'dub' });
      if (units.every((u) => me.vi.has(u.id) || me.asked.has(u.id))) return; // lượt khác đã lo phần này
      // Không tắt ngay: phần đã dịch vẫn đọc tiếp, tick() chỉ tắt khi hết câu để đọc mà AI vẫn lỗi
      me.aiFails = st.got ? 1 : me.aiFails + 1; // đã dịch được vài câu rồi mới đứt thì không tính là lỗi liên tiếp
      // AI trả lời hỏng: gửi lại y như cũ dễ hỏng tiếp, nên chia nhỏ lô; còn một câu mà vẫn hỏng thì bỏ câu đó
      const bad = code === 'parse';
      if (bad && units.length === 1) me.dead.add(units[0].id);
      if (bad) me.batch = Math.ceil(units.length / 2);
      me.aiErr = (r && r.error) || 'Không gọi được AI để dịch.';
      me.waitUntil = Date.now() + (bad ? 500 : 2000 * me.aiFails);
      if (me.open) openOriginal();
    };
    for (const u of units) me.asked.set(u.id, st);
    me.streams.add(st);
    const prev = me.units.slice(Math.max(0, me.units.indexOf(units[0]) - 3), me.units.indexOf(units[0]))
      .filter((u) => me.vi.has(u.id)).map((u) => ({ en: u.en, vi: me.vi.get(u.id) }));
    try {
      st.port = chrome.runtime.connect({ name: 'vl-ai-stream' });
      st.port.onMessage.addListener((m) => {
        if (st.over || !m) return;
        if (m.kind === 'part') take(m.t);
        else if (m.kind === 'done') done(m.result);
      });
      st.port.onDisconnect.addListener(() => { void chrome.runtime.lastError; done({ ok: false, code: 'network', error: 'Mất kết nối với extension.' }); });
      st.port.postMessage({ type: 'aiDubBatch', videoId: me.vid, title: me.title, channel: me.channel, prev, items: units.map((u) => ({ id: u.id, en: u.en, max: u.max })) });
    } catch (e) {
      done({ ok: false, code: 'network', error: 'Extension vừa cập nhật. Tải lại trang rồi thử lại nhé.' });
    }
  }

  /* ---------- sự kiện của trang ---------- */

  try {
    chrome.storage.onChanged.addListener((c, area) => {
      if (area !== 'local' || !S) return;
      if (c.pendingQuiz) {
        S.locked = !!c.pendingQuiz.newValue;
        if (S.locked) keepRest(); else if (S.hold) release();
      }
      if (c.aiCaps && S.ready) { S.caps = c.aiCaps.newValue || {}; pickVoice(); }
      if (c.settings) {
        S.cfg = VL.normSettings(c.settings.newValue);
        paintButton();
        if (S.cap) S.cap.style(S.cfg);
        if (S.ready && !S.open && !inAd()) duck();
        const me = S;
        if (S.ready) pickVoice();
        VL.viVoice(S.cfg.dubEdgeVoice, 0).then((v) => { if (S === me && v) me.voice = v; });
      }
    });
  } catch (e) { /* extension vừa cập nhật */ }

  document.addEventListener('yt-navigate-start', () => { if (S) stop(); else say(''); });
  document.addEventListener('yt-navigate-finish', () => { if (S && videoId() !== S.vid) stop(); attachButton(); });
  window.addEventListener('pagehide', () => stop());
  attachButton();
  setInterval(() => { if (!document.hidden) attachButton(); }, 1500); // YouTube dựng lại thanh điều khiển thì gắn lại nút
})();
