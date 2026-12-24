/* Vocab Lock – Thuyết minh và phụ đề tiếng Việt cho YouTube: nút trên trình phát, lịch đọc, âm lượng.
   Nút VI mở bảng công tắc (dub-menu.js): giọng thuyết minh, phụ đề Anh, phụ đề Việt. Phiên S chạy khi bật giọng hoặc phụ đề Việt;
   chỉ có phụ đề (S.voiced = false) thì vẫn dịch cuốn chiếu nhưng không giữ hình, không đụng âm lượng và tốc độ.
   Phụ đề Anh (yt-hook.js) -> đoạn đọc (dub-core.js) -> AI dịch (background, 'aiDubBatch') -> giọng vi-VN của Edge,
   hoặc máy chủ TTS của người dùng (dub-tts.js; lỗi thì giọng Edge đọc thay).
   Video không có phụ đề: S.ear (dub-listen.js) nghe tiếng video bằng Deepgram rồi thêm dần đoạn đọc vào S.units.
   Phụ đề trên màn hình do dub-caption.js vẽ; đưa chuột vào một từ, kéo chuột qua nhiều từ
   hoặc nhấn Alt + W (cả dòng) thì dừng video và mở hộp dịch nhanh của content.js. */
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
  const LABEL = 'Thuyết minh và phụ đề Việt (Vocab Lock)';
  const RUNNING = 'Đang thuyết minh tiếng Việt';
  const NOT_ENGLISH = 'Video này không nói tiếng Anh nên chưa dịch được.';
  const NO_AUDIO = 'Không lấy được tiếng của video này. Tải lại trang rồi thử lại nhé.';
  const NO_VOICE = 'Trình duyệt này không có giọng đọc tiếng Việt. Hãy mở video bằng Microsoft Edge, hoặc đặt máy chủ TTS riêng trong cài đặt.';
  const NO_SOUND = 'Trình duyệt chưa cho phát tiếng. Bấm vào video một lần rồi bật lại nhé.';

  let S = null;              // phiên đang chạy
  let maxRate = 0;           // mức 'Tốc độ đọc tối đa' đã lưu, để bảng hiện đúng cả khi chưa có phiên nào
  let btn = null, host = null, note = null, noteText = '', noteTimer = 0;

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

  /* ---------- nút trên trình phát ---------- */

  function el(tag, css, text) {
    const n = document.createElement(tag);
    if (css) n.style.cssText = css;
    if (text) n.textContent = text;
    return n;
  }

  /** Nút trên thanh điều khiển: bong bóng thoại có chữ VI, bấm thì mở bảng công tắc. Đang chạy thì tô trắng, có gạch đỏ; đang chuẩn bị thì nhấp nháy */
  function makeButton() {
    const b = el('button');
    b.className = 'ytp-button vl-dub-btn';
    b.type = 'button';
    b.setAttribute('aria-haspopup', 'menu');
    b.setAttribute('aria-label', LABEL);
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    const add = (tag, attrs) => {
      const n = document.createElementNS(NS, tag);
      for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
      svg.append(n);
      return n;
    };
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.style.cssText = 'display:block;margin:auto;width:24px;height:24px;pointer-events:none';
    b.vlBox = add('path', { d: 'M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-7l-4 3.5V17H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z', fill: 'none', stroke: '#fff', 'stroke-width': '1.8', 'stroke-linejoin': 'round' });
    b.vlText = add('text', { x: '12', y: '13.7', 'text-anchor': 'middle', fill: '#fff', 'font-size': '8.5', 'font-weight': '700', 'font-family': 'Roboto, Arial, sans-serif' });
    b.vlText.textContent = 'VI';
    b.vlBar = add('rect', { x: '4', y: '21.6', width: '16', height: '2.2', rx: '1.1', fill: '#f03' });
    b.append(svg);
    b.vlSvg = svg;
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      const keys = e.detail === 0; // bấm bằng bàn phím
      if (!keys) b.blur(); // để phím cách vẫn điều khiển video
      if (menu.isOpen) return menu.close();
      const yt = $('#movie_player .ytp-settings-button[aria-expanded="true"]');
      if (yt) yt.click(); // hai bảng nằm cùng chỗ: đóng bảng cài đặt của YouTube
      menu.open(player(), b, keys);
    });
    return b;
  }

  /* ---------- bảng công tắc ---------- */

  const ccBtn = () => $('#movie_player .ytp-subtitles-button');
  const ccOn = () => { const cc = ccBtn(); return !!cc && cc.getAttribute('aria-pressed') === 'true'; };
  /** Người xem tắt phụ đề bằng nút CC của YouTube thì phụ đề ở đây ẩn theo */
  const ccOff = () => { const cc = ccBtn(); return !S.ear && !!cc && cc.getAttribute('aria-pressed') === 'false'; };

  const menu = VLMENU.create({
    rows: [
      { id: 'voice', icon: 'mic', label: 'Thuyết minh tiếng Việt', on: () => !!S && S.want, run: setVoice },
      // Chưa chạy gì thì phụ đề tiếng Anh trên màn hình là của chính YouTube, công tắc này đi theo nút CC
      { id: 'en', text: 'EN', label: 'Phụ đề tiếng Anh', on: () => (S ? S.cfg.dubCapEn && !ccOff() : ccOn()), run: setEn },
      { id: 'vi', text: 'VI', label: 'Phụ đề tiếng Việt', on: () => !!S && S.cfg.dubCapVi && !ccOff(), run: setVi },
      { id: 'rate', icon: 'clock', label: 'Tốc độ đọc tối đa', value: () => (S ? S.cfg.dubMaxRate : maxRate), pick: setMaxRate,
        options: [1.2, 1.4, 1.6, 1.8, 2].map((x) => [x, `${String(x).replace('.', ',')}×${x === 1.4 ? ' (mặc định)' : ''}`]),
        hint: 'Giọng Việt đọc không kịp hình thì tự tăng tốc, nhiều nhất tới mức này.' },
      { id: 'more', icon: 'sliders', label: 'Cài đặt thuyết minh và phụ đề', run() { menu.close(); bg({ type: 'openOptions', page: 'dub' }); } }
    ],
    onSize() { paint(); placeNote(); }
  });

  let saving = Promise.resolve(); // ghi lần lượt, để hai công tắc bấm liền nhau không đè mất nhau
  /** Đổi cài đặt và nhớ cho các video sau */
  function savePref(patch) {
    if (S) S.cfg = { ...S.cfg, ...patch };
    saving = saving.then(() => chrome.storage.local.get('settings'))
      .then((d) => chrome.storage.local.set({ settings: { ...VL.normSettings(d.settings), ...patch } })).catch(() => {});
  }

  function setVoice(on) {
    if (!S) return on ? start(true) : undefined;
    if (!on) return S.cfg.dubCapVi ? voiceOff() : end();
    S.want = true;
    paint();
    if (S.ready) voiceOn(); // chưa thì start() lo khi chuẩn bị xong
  }

  function setEn(on) {
    savePref({ dubCapEn: on });
    if (S) return showCaps(on);
    const cc = ccBtn();
    if (cc && ccOn() !== on) cc.click();
    if (on) setTimeout(() => { if (!S && !ccOn()) say('Video này không có phụ đề của YouTube.', { ms: 4000 }); }, 700);
  }

  function setVi(on) {
    savePref({ dubCapVi: on });
    if (!S) return on ? start(false) : undefined;
    if (!on && !S.want) return end();
    showCaps(on);
  }

  /** Câu đang đọc cũng đổi theo ngay, nếu mức mới làm nó nhanh lên hoặc chậm lại */
  function setMaxRate(x) {
    const old = S && S.cfg.dubMaxRate, cur = S && S.cur;
    maxRate = x;
    savePref({ dubMaxRate: x });
    if (!cur || cur.tail || x === old) return;
    if (x > old ? cur.rate < VLDUB.topRate(old, S.rate) - 0.01 : cur.rate <= VLDUB.topRate(x, S.rate)) return;
    keepRest();
    tick();
  }

  function showCaps(on) {
    if (on && ccOff()) ccBtn().click();
    if (S.cap) S.cap.style(S.cfg);
    paint();
    paintCaption();
  }

  /** Người xem đã tắt cả giọng lẫn phụ đề Việt. Công tắc tiếng Anh vẫn đứng riêng: đang bật thì phụ đề của YouTube ở lại */
  const end = () => stop(S.cfg.dubCapEn && !ccOff());

  function paint() {
    menu.paint();
    if (!btn) return;
    const st = !S ? 'off' : !S.ready || S.want !== S.voiced ? 'loading' : S.voiced || (S.cfg.dubCapVi && !ccOff()) ? 'on' : 'off';
    btn.title = menu.isOpen ? '' : LABEL; // bảng đang mở thì chú thích che mất
    btn.setAttribute('aria-expanded', String(menu.isOpen));
    if (btn.dataset.state === st) return;
    btn.dataset.state = st;
    btn.vlBar.style.display = st === 'off' ? 'none' : '';
    btn.vlBox.setAttribute('fill', st === 'on' ? '#fff' : 'none');
    btn.vlText.setAttribute('fill', st === 'on' ? '#0f0f0f' : '#fff');
    if (btn.vlPulse) { btn.vlPulse.cancel(); btn.vlPulse = null; }
    if (st === 'loading') btn.vlPulse = btn.vlSvg.animate({ opacity: [1, 0.3, 1] }, { duration: 1100, iterations: Infinity });
  }

  const ccWatch = new MutationObserver(() => paint());

  function attachButton() {
    if (!alive()) return;
    if (!videoId()) return;
    if (btn && btn.isConnected) return;
    const cc = ccBtn();
    const bar = cc ? cc.parentNode : $('#movie_player .ytp-right-controls');
    if (!bar) return;
    btn = btn || makeButton();
    bar.insertBefore(btn, cc || bar.firstChild);
    ccWatch.disconnect();
    if (cc) ccWatch.observe(cc, { attributes: true, attributeFilter: ['aria-pressed'] });
    paint();
  }

  /* ---------- dòng trạng thái ---------- */

  /** Luôn nằm trên phụ đề và trên bảng công tắc */
  function placeNote() {
    if (host) host.style.bottom = `${Math.max(136, S && S.cap ? Math.ceil(S.cap.top) + 12 : 0, menu.top && menu.top + 10)}px`;
  }

  /** Dòng trạng thái phía trên nút VI. text rỗng = ẩn. buttons: [[nhãn, hàm]] */
  function say(text, { ms = 0, buttons = [] } = {}) {
    clearTimeout(noteTimer);
    noteText = text;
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

  /** Dòng báo lỗi ở lại tới khi người xem đóng, vì lúc đó mắt họ đang ở chỗ khác. settings: trang cài đặt cần mở */
  const sayFault = (text, settings, again) => say(text, { buttons: [...(settings ? [setupBtn(settings)] : []), ...(again ? [['Bật lại', again]] : []), ['Đóng', () => say('')]] });

  /** Lỗi khiến cả giọng lẫn phụ đề Việt không chạy tiếp được */
  function failWith(text, { settings = '', retry = false } = {}) {
    const want = S.want;
    stop();
    sayFault(text, settings, retry && (() => start(want)));
  }

  /** Lỗi của riêng giọng đọc: đang có phụ đề Việt thì chỉ tắt giọng */
  function voiceFail(text, { settings = '', retry = false } = {}) {
    if (!S.cfg.dubCapVi) return failWith(text, { settings, retry });
    voiceOff();
    sayFault(text, settings, retry && (() => { say(''); setVoice(true); }));
  }

  /** want: bật cả giọng thuyết minh; false: chỉ phụ đề tiếng Việt */
  async function start(want) {
    const v = $('#movie_player video'), vid = videoId();
    if (!v || !vid || S) return;
    const me = S = {
      vid, v, want, voiced: false, ear: null, cap: null, peek: null, rest: null, ready: false, units: [], vi: new Map(), asked: new Map(), retried: new Set(), dead: new Set(), streams: new Set(),
      next: 0, cur: null, hold: '', holdAt: 0, fill: true, open: false, ad: false, locked: false, first: true, noHold: false, selfPlay: false,
      base: v.volume, setVol: v.volume, rate: v.playbackRate, setRate: v.playbackRate,
      cps: VLDUB.CPS, lag: 0.6, fails: 0, aiFails: 0, aiErr: '', batch: BATCH, told: false, waitUntil: 0, title: '', channel: '', cfg: VL.normSettings({ dubCapVi: !want }), caps: {}, status: '', voice: null, tts: null, ttsRev: 0, timer: 0
    };
    paint();
    say('Đang lấy phụ đề tiếng Anh…');
    let d;
    try { await saving; d = await VL.getAll(); } catch (e) { d = null; }
    if (S !== me) return;
    if (!d) return failWith('Extension vừa cập nhật. Tải lại trang rồi thử lại nhé.');
    me.cfg = d.settings;
    me.caps = d.caps;
    me.locked = !!d.pendingQuiz;
    if (!d.caps.llm && !d.caps.dubLlm) return failWith('Cần cấu hình AI để dịch lời thoại.', { settings: 'dub' });
    const [canSpeak, cap] = await Promise.all([!me.want || findVoice(me), loadCaptions(vid)]);
    if (S !== me) return;
    if (me.want && !canSpeak && !me.cfg.dubCapVi) return failWith(NO_VOICE, { settings: 'dub' });
    if (cap.live) return failWith('Chưa hỗ trợ video phát trực tiếp.');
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
      if (!me.units.length) return failWith('Phụ đề của video này không có lời thoại.');
    }

    me.title = String(cap.title || '').slice(0, 200);
    me.channel = String(cap.channel || '').slice(0, 100);
    me.ready = true;
    paint();
    openCaptions();
    for (const [type, fn] of Object.entries(ON)) v.addEventListener(type, fn);
    me.timer = setInterval(() => { tick(); paintCaption(); }, 80);
    if (me.want) return voiceOn();
    say('Đã bật phụ đề tiếng Việt, đang dịch…', { ms: 4000 });
    tick();
  }

  /** Tìm giọng đọc được tiếng Việt. Trả false nếu máy không có giọng nào */
  async function findVoice(me) {
    const own = me.cfg.dubVoice === 'tts' && me.caps.tts;
    me.voice = me.voice || await VL.viVoice(me.cfg.dubEdgeVoice, own ? 800 : 3000);
    return !!(me.voice || own);
  }

  /** Phiên đã sẵn sàng: bắt đầu đọc từ chỗ đang xem */
  async function voiceOn() {
    const me = S, can = await findVoice(me);
    if (S !== me || !me.want || me.voiced) return;
    if (!can) return voiceFail(NO_VOICE, { settings: 'dub' });
    Object.assign(me, { voiced: true, fill: true, noHold: false, fails: 0, status: '' });
    pickVoice();
    me.next = VLDUB.locate(me.units, nowMs());
    if (!inAd()) duck();
    paint();
    say(me.v.paused ? 'Đã bật thuyết minh tiếng Việt. Bấm phát video để nghe.' : RUNNING, { ms: 4000 });
    tick();
  }

  /** Ngưng đọc, trả lại tiếng gốc; phụ đề và bản dịch vẫn chạy tiếp */
  function voiceOff() {
    S.want = false;
    if (S.voiced) {
      const held = S.hold;
      cancelSpeech();
      if (S.tts) S.tts.stop();
      Object.assign(S, { voiced: false, tts: null, ttsRev: 0, ttsTold: false, rest: null, hold: '', open: false });
      if (!inAd()) duck();
      say('');
      if (held && S.peek) S.peek.resume = true; else if (held && !S.locked) playOn();
    }
    paint();
  }

  /** cc: để phụ đề của YouTube bật hay tắt; bỏ trống thì trả về như trước khi bật */
  function stop(cc) {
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
    hookCmd({ cmd: 'restoreCc', on: cc });
    say('');
    paint();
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

  /* ---------- phụ đề trên màn hình, đưa chuột vào từ tiếng Anh để tra ---------- */

  let dwell = 0;

  function openCaptions() {
    const css = el('style', '', '#movie_player .ytp-caption-window-container{display:none!important}');
    css.id = 'vl-dub-css';
    document.head.append(css); // phụ đề của YouTube vẫn bật bên dưới, chỉ không vẽ ra
    S.cap = VLCAP.create({
      player: player(),
      onWord(w) { clearTimeout(dwell); dwell = setTimeout(() => { if (!pinned()) peek([w]); }, DWELL); },
      onLeave() { clearTimeout(dwell); },
      onPress() { // dừng hình ngay từ lúc nhấn, để dòng chữ đứng yên mà kéo
        clearTimeout(dwell);
        if (!canPeek()) return false;
        freeze();
        return S.peek.drag = true;
      },
      onPick(els, done) {
        if (!S || !S.peek) return;
        if (!done) { VLUI.close(); S.cap.look(els); return; }
        S.peek.drag = false;
        peek(els, els.length > 1);
      },
      onSize: placeNote
    });
    S.cap.style(S.cfg);
    VLUI.caption = peekLine;
    document.addEventListener('mousemove', onMove, true);
    document.addEventListener('click', onOutside, true);
    for (const t of ['mousedown', 'mouseup']) document.addEventListener(t, onPressed, true);
    document.documentElement.addEventListener('mouseleave', onMove);
  }

  function closeCaptions() {
    clearTimeout(dwell);
    VLUI.caption = null;
    document.removeEventListener('mousemove', onMove, true);
    document.removeEventListener('click', onOutside, true);
    for (const t of ['mousedown', 'mouseup']) document.removeEventListener(t, onPressed, true);
    document.documentElement.removeEventListener('mouseleave', onMove);
    if (S.peek) VLUI.close();
    if (S.cap) S.cap.remove();
    S.cap = null;
    const css = $('#vl-dub-css');
    if (css) css.remove();
  }

  function paintCaption() {
    if (!S || !S.cap || S.peek) return; // đang tra từ: giữ nguyên dòng
    const cap = S.shown = ccOff() || inAd() ? null : VLDUB.captionAt(S.units, nowMs());
    S.cap.show(cap, cap && S.cfg.dubCapVi ? VLDUB.viAt(cap, S.vi.get(cap.unit.id)) : '');
  }

  /** Chuột đang ở đâu so với từ đang tra và hộp dịch */
  function onMove(e) {
    if (!S || !S.peek) return;
    const path = e.type === 'mousemove' ? e.composedPath() : [];
    S.peek.out = near(path) ? 0 : S.peek.out || Date.now();
  }
  const near = (path) => path.includes(S.cap.host) || (VLUI.host && path.includes(VLUI.host));

  /** Đang giữ chuột thì khoan phát tiếp: phát rồi cú bấm lên hình mới tới nơi thì video lại dừng */
  function onPressed(e) { if (S && S.peek && !e.button) S.peek.down = e.type === 'mousedown'; }
  /** Bấm ra ngoài hộp dịch của cụm từ: thôi tra. Bấm lên hình thì chỉ đóng hộp, không tính là bấm dừng / phát */
  function onOutside(e) {
    if (!S || !S.peek || !S.peek.pin || VLUI.mode === 'more' || near(e.composedPath())) return;
    if (e.target.closest && e.target.closest('.html5-video-container')) { e.stopPropagation(); e.preventDefault(); }
    endPeek();
  }

  const canPeek = () => !!S && !!S.cap && !S.locked && !inAd() && VLUI.mode !== 'more';
  const pinned = () => !!S && !!S.peek && S.peek.pin && !!VLUI.mode;

  /** Dừng video, ngưng giọng Việt để tra nghĩa */
  function freeze() {
    if (S.peek) return;
    S.peek = { els: [], pin: false, drag: false, down: false, resume: !S.v.paused, out: 0, gone: 0 };
    keepRest();
    if (S.peek.resume) S.v.pause();
  }

  /**
   * Tra các từ liền nhau trên dòng phụ đề bằng hộp dịch nhanh, kèm cả câu làm ngữ cảnh.
   * pin: cụm từ người xem chủ động chọn, hộp ở lại tới khi bấm ra ngoài hoặc Esc; tra một từ thì rời chuột là đóng.
   */
  function peek(els, pin = false) {
    if (!canPeek() || !els.length || !els[0].isConnected) return;
    const text = VLDUB[pin ? 'barePhrase' : 'bareWord'](els.map((w) => w.textContent).join(' ')), p = S.peek;
    if (p && VLUI.mode && p.els.length === els.length && p.els[0] === els[0]) return;
    if (!text) { if (p && !VLUI.mode) endPeek(); return; }
    freeze();
    Object.assign(S.peek, { els, pin, out: 0, gone: 0 });
    S.cap.look(els);
    VLUI.quick(text, S.shown ? S.shown.unit.en : '', S.cap.rect(els));
  }

  /** Alt + W khi không bôi đen gì: dịch cả dòng phụ đề đang hiện. Đang tra một cụm từ thì để yên cụm đó */
  function peekLine() {
    if (!canPeek() || pinned()) return;
    if (S.shown) peek(S.cap.words, true); else say('Lúc này không có lời thoại nào để dịch.', { ms: 3000 });
  }

  /** Đã tra xong chưa: rời chuột khỏi từ và hộp dịch, hoặc tự đóng hộp. Đang xem Chi tiết / lưu từ thì cứ chờ */
  function peekDone() {
    const p = S.peek, mode = VLUI.mode, now = Date.now();
    if (mode) p.gone = 0; else p.gone = p.gone || now;
    if (mode === 'more' || p.drag || p.down) return false;
    if (mode ? p.pin || !p.out || now - p.out < LEAVE : now - p.gone < 200) return false; // giữa hai hộp có một thoáng chưa có gì mở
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
  const duck = () => setVolume(S.voiced ? S.base * (S.cfg.dubOrigVolume / 100) : S.base);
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
    if (!S.voiced) return follow();
    if (S.v.paused && !S.hold) return pump(); // người xem dừng: vẫn dịch cho đủ phần phía trước
    if (S.v.seeking) return;
    const t = nowMs(), me = S;
    if (S.ear && (!S.v.muted || S.cfg.dubCapVi)) { S.ear.step(t); if (S !== me) return; }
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
      if (S.ear.dry > 20000) return failWith(NO_AUDIO);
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
      if (S.tts.off) return voiceFail(S.tts.off, { settings: 'dub', retry: true });
      openOriginal('Máy chủ TTS đang lỗi, tạm phát tiếng gốc…');
      if (S.hold) release();
      S.next++;
      return;
    }
    if (S.open) { S.open = false; duck(); say(''); }
    if (S.hold) release();
    if (made === 'ok') speakClip(u, vi, t, S.tts.clip(u.id)); else speak(u, vi, t);
  }

  /** Chỉ có phụ đề Việt: dịch từ dòng đang hiện trở đi, chậm thì báo chứ không giữ hình */
  function follow() {
    const me = S, t = nowMs();
    if (S.ear && !S.v.paused && !S.v.seeking) {
      S.ear.step(t);
      if (S !== me) return;
      if (S.ear.dry > 20000) return failWith(NO_AUDIO);
    }
    if (ccOff()) return; // không hiện gì thì khỏi dịch
    S.next = VLDUB.playing(S.units, t);
    pump();
    const u = S.units[S.next], late = !!u && u.s <= t && !S.vi.has(u.id) && !S.dead.has(u.id);
    if (late && S.aiFails >= AI_TRIES) return failWith(S.aiErr, { retry: true });
    const text = late ? (S.aiFails ? `${S.aiErr} Đang tự thử lại…` : 'Đang dịch phụ đề…') : S.ear && !S.ear.ready(t) ? HOLD_TEXT.listen : '';
    if (text === noteText || (noteText && noteText !== S.status)) return; // đang có lời báo khác thì để yên
    S.status = text;
    say(text, { buttons: late && S.aiFails ? [setupBtn('dub')] : [] });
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
    const cur = S.cur = { u, vi, clip, audio, rate: plan.voice, timers: [] };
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
      if (e && e.name === 'NotAllowedError') return voiceFail(NO_SOUND);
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
      if (code === 'not-allowed') return voiceFail(NO_SOUND);
      if (!tries && !cur.b1) return speak(u, vi, nowMs(), { tries: 1, from });
      if (++S.fails >= 3) return voiceFail('Mất kết nối giọng đọc của Edge. Kiểm tra mạng rồi bật lại nhé.', { retry: true });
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
      if (area !== 'local') return;
      if (c.settings) maxRate = VL.normSettings(c.settings.newValue).dubMaxRate;
      if (!S) { if (c.settings) menu.paint(); return; }
      if (c.pendingQuiz) {
        S.locked = !!c.pendingQuiz.newValue;
        if (S.locked) keepRest(); else if (S.hold) release();
      }
      if (c.aiCaps && S.ready) { S.caps = c.aiCaps.newValue || {}; if (S.voiced) pickVoice(); }
      if (c.settings) {
        S.cfg = VL.normSettings(c.settings.newValue);
        if (!S.want && !S.cfg.dubCapVi && VL.normSettings(c.settings.oldValue).dubCapVi) return end(); // tắt phụ đề Việt ở trang cài đặt
        paint();
        if (S.cap) S.cap.style(S.cfg);
        if (S.ready && !S.open && !inAd()) duck();
        const me = S;
        if (S.voiced) pickVoice();
        VL.viVoice(S.cfg.dubEdgeVoice, 0).then((v) => { if (S === me && v) me.voice = v; });
      }
    });
    maxRate = VL.normSettings().dubMaxRate;
    chrome.storage.local.get('settings').then((d) => { maxRate = VL.normSettings(d.settings).dubMaxRate; menu.paint(); }).catch(() => {});
  } catch (e) { /* extension vừa cập nhật */ }

  document.addEventListener('yt-navigate-start', () => { menu.close(); if (S) stop(); else say(''); });
  document.addEventListener('yt-navigate-finish', () => { if (S && videoId() !== S.vid) stop(); attachButton(); });
  window.addEventListener('pagehide', () => stop());
  attachButton();
  setInterval(() => { if (!document.hidden) attachButton(); }, 1500); // YouTube dựng lại thanh điều khiển thì gắn lại nút
})();
