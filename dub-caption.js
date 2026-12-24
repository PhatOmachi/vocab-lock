/* Vocab Lock – Thuyết minh YouTube: phụ đề Anh, Việt (bật tắt độc lập) tự vẽ trên trình phát, thay cho phụ đề của YouTube khi đang bật.
   Gạch chân từ đang nói, đổi được phông / cỡ / vị trí, báo cho dub.js khi chuột vào một từ hay kéo chọn một cụm từ. Trang cài đặt dùng lại để xem trước. */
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
.solo .vi{color:#fff;font-size:1em;margin-top:0}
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
.sp{padding:.14em 0;text-decoration:none solid #ffd54a max(2px,.075em);text-underline-offset:.2em;text-decoration-skip-ink:none}
.row .look.look{text-decoration-line:underline;background:rgba(255,213,74,.3)}
.look:not(.a){padding-left:0;margin-left:0;border-top-left-radius:0;border-bottom-left-radius:0}
.look:not(.z){padding-right:0;margin-right:0;border-top-right-radius:0;border-bottom-right-radius:0}
.row.drag .w{cursor:text}
.row.drag .w:not(.look):hover{background:none}`;

  /**
   * player: phần tử chứa (đã có position). onWord(el): chuột vừa vào một từ; onLeave(): vừa rời từ.
   * onPress(): vừa nhấn chuột lên một từ, trả true thì cho chọn; onPick(els, xong?): các từ liền nhau đang được chọn, xong = đã thả chuột.
   * onSize(): khung phụ đề đổi chỗ hoặc đổi chiều cao. height: chiều cao giả định để tính cỡ chữ (trang cài đặt).
   */
  function create({ player, onWord = () => {}, onLeave = () => {}, onPress = () => false, onPick = () => {}, onSize = () => {}, height = 0 }) {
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

    let cfg = { font: '', size: 100, align: 'center', en: true, vi: true };
    let line = null, sub = '', words = [], gaps = [], on = -1, over = null, drag = null, px = 0, bottom = 0;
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

    /** Hiện dòng nào: tắt tiếng Anh mà chưa có bản dịch thì ẩn cả khung */
    function reveal() {
      en.style.display = cfg.en ? '' : 'none';
      box.classList.toggle('solo', !cfg.en);
      row.style.display = line && (cfg.en || sub) ? '' : 'none';
    }

    function layout() {
      reveal();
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

    /** below: dòng tiếng Việt nằm dưới, '' nếu đang tắt hoặc chưa dịch xong (bản dịch có thể tới sau khi dòng đã hiện) */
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
        endDrag();
        row.classList.remove('look');
        const span = (cls, t) => { const s = document.createElement('span'); s.className = cls; s.textContent = t; return s; };
        words = line ? line.words.map((w) => span('w', w.t)) : [];
        gaps = words.slice(1).map(() => span('sp', ' ')); // gaps[i]: khoảng trắng sau từ thứ i
        text.replaceChildren(...words.flatMap((w, i) => (gaps[i] ? [w, gaps[i]] : [w])));
        if (line) layout(); else reveal();
      } else if (fresh) layout();
      const i = cap ? cap.i : -1;
      if (i === on) return;
      if (words[on]) words[on].classList.remove('on');
      if (words[i]) words[i].classList.add('on');
      on = i;
    }

    /** Đánh dấu các từ đang tra nghĩa, liền nhau trên dòng (null: thôi) */
    function look(els) {
      const a = els ? words.indexOf(els[0]) : -1, z = els ? a + els.length - 1 : -1;
      const mark = (el, i, last) => { el.classList.toggle('look', a >= 0 && i >= a && i <= last); };
      words.forEach((w, i) => { mark(w, i, z); w.classList.toggle('a', i === a); w.classList.toggle('z', i === z); });
      gaps.forEach((g, i) => mark(g, i, z - 1));
      row.classList.toggle('look', a >= 0);
    }

    /* Kéo chuột để chọn cụm từ: từ chỗ nhấn tới từ gần con trỏ nhất, con trỏ ra ngoài dòng chữ vẫn tính */
    function nearest(x, y) {
      const far = (w) => { const r = w.getBoundingClientRect(); return Math.max(r.top - y, y - r.bottom, 0) * 4 + Math.max(r.left - x, x - r.right, 0); };
      return words.reduce((best, w, i) => { const d = far(w); return d < best.d ? { d, i } : best; }, { d: Infinity, i: 0 }).i;
    }
    const range = () => words.slice(Math.min(drag.from, drag.to), Math.max(drag.from, drag.to) + 1);
    function onDrag(e) {
      if (!(e.buttons & 1)) return onDrop(); // thả chuột ở ngoài cửa sổ
      const i = nearest(e.clientX, e.clientY);
      if (i === drag.to) return;
      drag.to = i;
      onPick(range(), false);
    }
    function onDrop() {
      const els = range();
      endDrag();
      // Thả chuột ở chỗ khác từ lúc nhấn thì trình duyệt báo 'click' lên trình phát: chặn lại, không thì video phát / dừng
      const eat = (e) => { if (!e.composedPath().includes(host)) { e.stopImmediatePropagation(); e.preventDefault(); } };
      window.addEventListener('click', eat, true);
      setTimeout(() => window.removeEventListener('click', eat, true), 0);
      onPick(els, true);
    }
    function endDrag() {
      drag = null;
      row.classList.remove('drag');
      window.removeEventListener('mousemove', onDrag, true);
      window.removeEventListener('mouseup', onDrop, true);
    }

    // Chỉ chuột thật sự di chuyển mới tính: dòng phụ đề đổi dưới con trỏ đứng yên thì không
    const wordOf = (e) => (e.target && e.target.classList && e.target.classList.contains('w') ? e.target : null);
    root.addEventListener('mousemove', (e) => { const w = wordOf(e); if (w && w !== over) { over = w; if (!drag) onWord(w); } });
    root.addEventListener('mouseout', (e) => { if (over && wordOf(e) === over) { over = null; onLeave(); } });
    root.addEventListener('mousedown', (e) => {
      const i = words.indexOf(wordOf(e));
      if (e.button || i < 0 || !onPress()) return;
      e.preventDefault();
      drag = { from: i, to: i };
      row.classList.add('drag');
      window.addEventListener('mousemove', onDrag, true);
      window.addEventListener('mouseup', onDrop, true);
    });
    for (const t of ['click', 'dblclick', 'mousedown', 'mouseup', 'pointerdown', 'pointerup']) root.addEventListener(t, (e) => e.stopPropagation()); // bấm vào từ không làm video dừng / phát

    const watch = new ResizeObserver(() => layout());
    player.append(host);
    watch.observe(player);
    layout();
    return {
      host, show, look,
      get words() { return words; },
      style(c) { cfg = { font: c.dubCapFont, size: c.dubCapSize, align: c.dubCapAlign, en: c.dubCapEn, vi: c.dubCapVi }; layout(); },
      /** Mép trên của phụ đề cách đáy trình phát bao nhiêu (tính sẵn vài dòng cho đỡ nhảy) */
      get top() { return bottom + Math.max(line ? box.offsetHeight : 0, px * (cfg.en && cfg.vi ? 4.7 : 3.3)); },
      /** Chỗ đặt hộp dịch cho các từ này; null nếu phụ đề đang ẩn */
      rect(els) {
        const b = box.getBoundingClientRect(), r = els.map((w) => w.getBoundingClientRect()).filter((x) => x.width);
        if (!b.width) return null;
        return { left: r.length ? Math.min(...r.map((x) => x.left)) : b.left, right: r.length ? Math.max(...r.map((x) => x.right)) : b.right, top: b.top, bottom: b.bottom, above: true };
      },
      remove() { endDrag(); watch.disconnect(); host.remove(); }
    };
  }

  return { create };
})();
