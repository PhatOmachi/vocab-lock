/* Vocab Lock – Thuyết minh YouTube: phụ đề tiếng Anh kèm dòng dịch tự vẽ trên trình phát, thay cho phụ đề của YouTube khi đang bật.
   Gạch chân từ đang nói, đổi được phông / cỡ / vị trí, báo cho dub.js khi chuột vào một từ. Trang cài đặt dùng lại để xem trước. */
var VLCAP = (() => {
  const YT_FONT = '"YouTube Noto", Roboto, "Segoe UI", Arial, sans-serif';
  const YT_RATIO = 1 / 22.5; // cỡ chữ 100% của YouTube so với chiều cao trình phát (đo trên trang thật)
  const CSS = `
:host{all:initial;position:absolute;inset:0;z-index:58;pointer-events:none;display:block}
.row{position:absolute;left:4%;right:4%;display:flex;justify-content:center}
.box{box-sizing:border-box;max-width:80%;padding:.16em .42em .24em;border-radius:.22em;background:rgba(8,8,8,.75);color:#fff;
  line-height:1.42;text-align:center;text-wrap:balance;overflow-wrap:anywhere;user-select:none;-webkit-user-select:none}
.vi{color:#ffe08a;font-size:.9em;margin-top:.1em}
.vi:empty{display:none}
.row[data-align=left]{justify-content:flex-start}
.row[data-align=right]{justify-content:flex-end}
.row:not([data-align=center]) .box{max-width:46%}
.row[data-align=left] .box{text-align:left}
.row[data-align=right] .box{text-align:right}
.w{pointer-events:auto;cursor:pointer;padding:.14em .09em;margin:0 -.09em;border-radius:.16em;
  text-decoration:none solid #ffd54a max(2px,.075em);text-underline-offset:.2em;text-decoration-skip-ink:none}
.w.on{text-decoration-line:underline}
.w:hover{background:rgba(255,255,255,.2)}
.row.look .w.on{text-decoration-line:none}
.row .w.look.look{text-decoration-line:underline;background:rgba(255,213,74,.3)}`;

  /**
   * player: phần tử chứa (đã có position). onWord(el, bấm?): chuột vừa vào một từ; onLeave(): vừa rời từ.
   * onSize(): khung phụ đề đổi chỗ hoặc đổi chiều cao. height: chiều cao giả định để tính cỡ chữ (trang cài đặt).
   */
  function create({ player, onWord = () => {}, onLeave = () => {}, onSize = () => {}, height = 0 }) {
    const host = document.createElement('vl-cap');
    const root = host.attachShadow({ mode: 'open' });
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(CSS);
    root.adoptedStyleSheets = [sheet];
    const row = document.createElement('div'), box = document.createElement('div'), en = document.createElement('div'), vi = document.createElement('div');
    const text = document.createElement('span'), viText = document.createElement('span');
    row.className = 'row';
    box.className = 'box';
    row.style.display = 'none';
    vi.className = 'vi';
    vi.lang = 'vi';
    en.append(text);
    box.append(en, vi);
    row.append(box);
    root.append(row);
    host.lang = 'en';

    let cfg = { font: '', size: 100, align: 'center', both: true };
    let line = null, sub = '', words = [], on = -1, over = null, looked = null, px = 0, bottom = 0;
    let ytRatio = YT_RATIO, ytFont = YT_FONT;

    /** Người xem có thể đã chỉnh phông / cỡ phụ đề trong YouTube: lấy đó làm mức mặc định */
    function followYouTube() {
      const seg = player.querySelector('.ytp-caption-segment');
      if (!seg || !player.clientHeight) return;
      const st = getComputedStyle(seg), size = parseFloat(st.fontSize);
      if (size > 4) ytRatio = Math.min(0.2, size / player.clientHeight);
      if (st.fontFamily) ytFont = st.fontFamily;
    }

    /** Khung ôm sát chữ (chữ xuống dòng thì trình duyệt để khung rộng hết cỡ) */
    function fit() {
      box.style.width = '';
      if (!line) return;
      const pad = parseFloat(getComputedStyle(box).paddingLeft) * 2;
      const w = Math.max(text.getBoundingClientRect().width, sub ? viText.getBoundingClientRect().width : 0);
      if (w) box.style.width = `${Math.ceil(w + pad) + 1}px`;
    }

    function layout() {
      if (!height) followYouTube();
      const H = height || player.clientHeight, bar = player.querySelector('.ytp-chrome-bottom');
      px = Math.max(11, H * ytRatio * (cfg.size / 100));
      bottom = height ? 18 : ((bar && bar.offsetHeight) || 48) + 24; // luôn chừa chỗ cho thanh điều khiển để chữ không nhảy dưới con trỏ
      row.dataset.align = cfg.align;
      row.style.bottom = `${bottom}px`;
      box.style.fontSize = `${px.toFixed(1)}px`;
      box.style.fontFamily = cfg.font ? `"${cfg.font}", ${ytFont}` : ytFont;
      fit();
      onSize();
    }

    /** below: dòng tiếng Việt nằm dưới, '' thì chỉ có tiếng Anh (bản dịch có thể tới sau khi dòng đã hiện) */
    function show(cap, below = '') {
      const next = cap ? cap.line : null, vn = next ? below : '';
      const fresh = vn !== sub;
      if (fresh) {
        sub = vn;
        viText.textContent = vn;
        vi.replaceChildren(...(vn ? [viText] : []));
      }
      if (next !== line) {
        line = next;
        on = -1;
        looked = null;
        row.classList.remove('look');
        words = line ? line.words.map((w) => { const s = document.createElement('span'); s.className = 'w'; s.textContent = w.t; return s; }) : [];
        text.replaceChildren(...words.flatMap((s, i) => (i ? [' ', s] : [s])));
        row.style.display = line ? '' : 'none';
        if (line) layout();
      } else if (fresh) layout();
      const i = cap ? cap.i : -1;
      if (i === on) return;
      if (words[on]) words[on].classList.remove('on');
      if (words[i]) words[i].classList.add('on');
      on = i;
    }

    /** Đánh dấu từ đang tra nghĩa (null: thôi) */
    function look(el) {
      if (looked) looked.classList.remove('look');
      looked = el;
      if (el) el.classList.add('look');
      row.classList.toggle('look', !!el);
    }

    // Chỉ chuột thật sự di chuyển mới tính: dòng phụ đề đổi dưới con trỏ đứng yên thì không
    const wordOf = (e) => (e.target && e.target.classList && e.target.classList.contains('w') ? e.target : null);
    root.addEventListener('mousemove', (e) => { const w = wordOf(e); if (w && w !== over) { over = w; onWord(w, false); } });
    root.addEventListener('mouseout', (e) => { if (over && wordOf(e) === over) { over = null; onLeave(); } });
    root.addEventListener('click', (e) => { const w = wordOf(e); if (w) onWord(w, true); });
    for (const t of ['click', 'dblclick', 'mousedown', 'mouseup', 'pointerdown', 'pointerup']) root.addEventListener(t, (e) => e.stopPropagation()); // bấm vào từ không làm video dừng / phát

    const watch = new ResizeObserver(() => layout());
    player.append(host);
    watch.observe(player);
    layout();
    return {
      host, show, look,
      style(c) { cfg = { font: c.dubCapFont, size: c.dubCapSize, align: c.dubCapAlign, both: c.dubCapLang !== 'en' }; layout(); },
      /** Mép trên của phụ đề cách đáy trình phát bao nhiêu (tính sẵn vài dòng cho đỡ nhảy) */
      get top() { return bottom + Math.max(line ? box.offsetHeight : 0, px * (cfg.both ? 4.7 : 3.3)); },
      rect(el) { const w = el.getBoundingClientRect(), b = box.getBoundingClientRect(); return { left: w.left, right: w.right, top: b.top, bottom: b.bottom, above: true }; },
      remove() { watch.disconnect(); host.remove(); }
    };
  }

  return { create };
})();
