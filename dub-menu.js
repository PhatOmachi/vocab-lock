/* Vocab Lock – Thuyết minh YouTube: bảng công tắc mở từ nút VI trên trình phát, dựng theo bảng cài đặt của YouTube.
   Chỉ lo phần vẽ, mở / đóng và bàn phím; mỗi dòng làm gì do dub.js khai báo. Thêm chức năng mới = thêm một dòng vào rows. */
var VLMENU = (() => {
  // Kích thước, màu đo từ .ytp-settings-menu thật và trang con của nó (12/2026). Nền đậm hơn một chút vì chữ khó đọc trên cảnh sáng
  const CSS = `
:host{all:initial;position:absolute;inset:0;z-index:2300;pointer-events:none;display:none}
:host([data-open]){display:block}
.menu{box-sizing:border-box;position:absolute;right:12px;width:min(385px,calc(100% - 24px));padding:8px;border-radius:12px;overflow:hidden auto;overscroll-behavior:contain;
  pointer-events:auto;background:rgba(0,0,0,.7);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);color:#eee;
  font:400 14px/1.3 "YouTube Noto",Roboto,Arial,Helvetica,sans-serif;text-shadow:0 0 2px rgba(0,0,0,.5);user-select:none;-webkit-user-select:none}
.row{all:unset;box-sizing:border-box;display:flex;align-items:center;width:100%;min-height:48px;padding:4px 8px;border-radius:8px;cursor:pointer}
.row:hover{background:rgba(255,255,255,.1)}
.row:focus-visible{outline:2px solid #fff;outline-offset:-2px}
.row>svg{flex:none;width:24px;height:24px;margin-right:24px}
.label{flex:1;min-width:0;padding-right:15px}
.tog{flex:none;position:relative;width:40px;height:24px;border-radius:12px;background:rgba(0,0,0,.3);transition:background .08s}
.tog::after{content:"";position:absolute;left:2px;top:2px;width:20px;height:20px;border-radius:50%;background:rgba(255,255,255,.7);transition:transform .08s,background .08s}
.row[aria-checked=true] .tog{background:rgba(255,255,255,.3)}
.row[aria-checked=true] .tog::after{transform:translateX(16px);background:#fff}
.val{flex:none;color:rgba(255,255,255,.7)}
.go{flex:none;display:flex;opacity:.7;transform:rotate(-90deg)}
.menu.sub{width:min(300px,calc(100% - 24px));padding-top:0}
.head{display:flex;align-items:center;margin:0 -8px 8px;padding:8px;border-bottom:1px solid rgba(255,255,255,.2)}
.back{all:unset;display:flex;align-items:center;flex:1;min-height:40px;border-radius:8px;font-weight:500;cursor:pointer}
.back>svg{flex:none;width:20px;height:20px;margin:0 6px;transform:rotate(90deg)}
.back:hover,.opt:hover{background:rgba(255,255,255,.1)}
.back:focus-visible,.opt:focus-visible{outline:2px solid #fff;outline-offset:-2px}
.opt{all:unset;box-sizing:border-box;display:flex;align-items:center;width:100%;min-height:40px;padding:0 20px 0 10px;border-radius:8px;cursor:pointer}
.opt>svg{flex:none;width:18px;height:18px;margin-right:12px;visibility:hidden}
.opt[aria-checked=true]>svg{visibility:visible}
.hint{padding:0 10px 8px;color:rgba(255,255,255,.7);font-size:13px}
@media (forced-colors:active){.tog,.menu{border:1px solid}.tog::after{background:ButtonText}}`;

  // Bảng còn mở thì thanh điều khiển ở lại, như khi mở bảng của YouTube
  const PAGE_CSS = '#movie_player[data-vl-menu]{cursor:auto!important}#movie_player[data-vl-menu] .ytp-chrome-bottom{opacity:1!important}';

  function make(tag, cls, text) {
    const n = document.createElement(tag);
    n.className = cls;
    if (tag === 'button') n.type = 'button';
    if (text) n.append(text);
    return n;
  }

  /** Khung có chữ (EN, VI) cùng nét với các icon của YouTube */
  function badge(text) {
    const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
    const add = (tag, attrs) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); svg.append(n); return n; };
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    add('rect', { x: '2', y: '4', width: '20', height: '16', rx: '2', fill: 'none', stroke: 'currentColor', 'stroke-width': '2' });
    add('text', { x: '12', y: '15.4', 'text-anchor': 'middle', fill: 'currentColor', 'font-size': '9.5', 'font-weight': '700', 'font-family': 'Roboto, Arial, sans-serif' }).textContent = text;
    return svg;
  }

  /**
   * rows: [{ id, icon: tên icon trong VL.icon | text: chữ trong khung, label, … }], mỗi dòng thuộc một trong ba kiểu:
   *   công tắc: on() cho biết đang bật hay không, run(bật?) được gọi khi bấm;
   *   chọn một mức: value() là mức đang dùng, options: [[mức, chữ]], pick(mức), hint: lời giải thích ở đầu trang con;
   *   mục bấm: run().
   * onSize(): bảng vừa mở, đóng hoặc đổi chiều cao.
   */
  function create({ rows, onSize = () => {} }) {
    const host = document.createElement('vl-menu');
    const root = host.attachShadow({ mode: 'open' });
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(CSS);
    root.adoptedStyleSheets = [sheet];
    const menu = make('div', 'menu');
    menu.setAttribute('role', 'menu');
    root.append(menu);
    const pageStyle = document.createElement('style');
    pageStyle.textContent = PAGE_CSS;
    let opener = null, sub = null; // sub: dòng đang mở trang con

    const items = rows.map((r) => {
      const b = make('button', 'row'), end = make('span', r.on ? 'tog' : 'go');
      b.dataset.id = r.id;
      b.setAttribute('role', r.on ? 'menuitemcheckbox' : 'menuitem');
      if (!r.on) end.append(VL.icon('chevron', 16));
      b.append(r.text ? badge(r.text) : VL.icon(r.icon, 24), make('span', 'label', r.label));
      if (r.options) { b.setAttribute('aria-haspopup', 'menu'); b.append(make('span', 'val')); }
      b.append(end);
      b.addEventListener('click', (e) => {
        if (r.options) return page(r, e.detail === 0);
        if (r.on) r.run(!r.on()); else r.run();
        paint();
      });
      return b;
    });

    /** Chữ của mức đang dùng; mức lạ (sửa tay, nhập từ file) thì hiện nguyên số */
    const nameOf = (r) => { const v = r.value(), o = r.options.find((x) => x[0] === v); return o ? o[1] : String(v); };

    function paint() {
      rows.forEach((r, i) => {
        if (r.on) items[i].setAttribute('aria-checked', String(!!r.on()));
        if (r.options) items[i].querySelector('.val').textContent = nameOf(r);
      });
      if (sub) for (const b of menu.querySelectorAll('.opt')) b.setAttribute('aria-checked', String(b.vlValue === sub.value()));
    }

    /** Sang trang con của dòng r, hoặc về trang chính (null). focus: đang dùng bàn phím */
    function page(r, focus) {
      const from = sub;
      sub = r;
      menu.classList.toggle('sub', !!r);
      menu.setAttribute('aria-label', r ? r.label : 'Thuyết minh và phụ đề (Vocab Lock)');
      if (r) {
        const head = make('div', 'head'), back = make('button', 'back', r.label);
        back.setAttribute('role', 'menuitem');
        back.setAttribute('aria-label', `${r.label}, quay lại`);
        back.prepend(VL.icon('chevron', 20));
        back.addEventListener('click', (e) => page(null, e.detail === 0));
        head.append(back);
        menu.replaceChildren(head, ...(r.hint ? [make('div', 'hint', r.hint)] : []), ...r.options.map(([v, text]) => {
          const b = make('button', 'opt', text);
          b.vlValue = v;
          b.setAttribute('role', 'menuitemradio');
          b.prepend(VL.icon('check', 18));
          b.addEventListener('click', (e) => { r.pick(v); page(null, e.detail === 0); });
          return b;
        }));
      } else menu.replaceChildren(...items);
      menu.scrollTop = 0;
      paint();
      if (focus) (r ? menu.querySelector('.opt[aria-checked=true]') || menu.querySelector('.opt') : items[Math.max(0, rows.indexOf(from))]).focus();
      if (opener) onSize();
    }

    /** by: nút mở bảng; focus: mở bằng bàn phím thì đưa tiêu điểm vào dòng đầu */
    function open(player, by, focus) {
      if (opener) return;
      opener = by;
      const bar = player.querySelector('.ytp-chrome-bottom'), low = ((bar && bar.offsetHeight) || 48) + 3;
      menu.style.bottom = `${low}px`;
      menu.style.maxHeight = `calc(100% - ${low + 12}px)`;
      if (host.parentNode !== player) player.append(host);
      if (!pageStyle.isConnected) document.head.append(pageStyle);
      player.setAttribute('data-vl-menu', '');
      page(null);
      host.setAttribute('data-open', '');
      document.addEventListener('click', outside, true);
      document.addEventListener('keydown', onKey, true);
      if (focus) items[0].focus();
      onSize();
    }

    function close() {
      if (!opener) return;
      const by = opener, inside = !!root.activeElement;
      opener = null;
      host.removeAttribute('data-open');
      host.parentNode.removeAttribute('data-vl-menu');
      document.removeEventListener('click', outside, true);
      document.removeEventListener('keydown', onKey, true);
      if (inside) by.focus();
      onSize();
    }

    function outside(e) {
      const path = e.composedPath();
      if (!e.isTrusted) return; // công tắc tiếng Anh tự bấm hộ nút CC, không phải người xem bấm ra ngoài
      if (path.includes(host) || path.includes(opener)) return;
      close();
      // Như bảng của YouTube: bấm vào hình lúc bảng đang mở thì chỉ đóng bảng, không dừng video
      if (e.target.closest && e.target.closest('.html5-video-container')) { e.stopPropagation(); e.preventDefault(); }
    }
    function onKey(e) {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      close();
    }

    menu.addEventListener('mousedown', (e) => e.preventDefault()); // không giữ tiêu điểm, để phím cách vẫn điều khiển video
    menu.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft' && sub) { e.preventDefault(); return page(null, true); }
      const step = { ArrowDown: 1, ArrowUp: -1 }[e.key], list = [...menu.querySelectorAll('button')];
      if (!step) return;
      e.preventDefault();
      list[(list.indexOf(root.activeElement) + step + list.length) % list.length].focus();
    });
    for (const t of ['click', 'dblclick', 'mousedown', 'mouseup', 'pointerdown', 'pointerup', 'keydown', 'keyup']) host.addEventListener(t, (e) => e.stopPropagation()); // không lọt xuống trình phát

    return {
      host, open, close, paint,
      get isOpen() { return !!opener; },
      /** Mép trên của bảng cách đáy trình phát bao nhiêu; 0 khi đang đóng */
      get top() { return opener ? parseFloat(menu.style.bottom) + menu.offsetHeight : 0; }
    };
  }

  return { create };
})();
