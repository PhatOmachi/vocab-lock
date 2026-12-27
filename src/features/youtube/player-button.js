/* Nút VI: bong bóng thoại có chữ VI, nằm trên thanh điều khiển (player). Ở Shorts là nút tròn:
   có tên, trong cột bên phải (column), hoặc trên góc hình khi cửa sổ thấp (corner).
   Đang chạy thì tô đặc, có gạch đỏ; đang chuẩn bị thì nhấp nháy */

// Màu theo biến của YouTube để hợp cả nền sáng lẫn nền tối (cột nút của Shorts nằm ngoài hình)
const ROUND = 'box-sizing:border-box;display:flex;padding:0;border:0;color:inherit;width:48px;height:48px;border-radius:50%;cursor:pointer;background:var(--yt-sys-color-baseline--additive-background,rgba(128,128,128,.25))';
const ON_VIDEO = ';color:#fff;background:rgba(0,0,0,.3);margin-right:8px;pointer-events:auto';
const COLUMN = 'display:flex;flex-direction:column;align-items:center;flex:none;width:48px;height:78px;color:var(--yt-sys-color-baseline--text-primary,#8a8a8a);--vl-ink:var(--yt-sys-color-baseline--text-primary-inverse,#fff)';
const NAME = 'margin-top:4px;font:400 12px/18px Roboto,Arial,sans-serif;white-space:nowrap;cursor:default';

const NS = 'http://www.w3.org/2000/svg';

function svgNode(tag, attrs, ...kids) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  n.append(...kids);
  return n;
}

/** onClick(bấm bằng bàn phím?) */
export function createPlayerButton({ label, onClick }) {
  const box = svgNode('path', { d: 'M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-7l-4 3.5V17H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8', 'stroke-linejoin': 'round' });
  const text = svgNode('text', { x: '12', y: '13.7', 'text-anchor': 'middle', fill: 'currentColor', 'font-size': '8.5', 'font-weight': '700', 'font-family': 'Roboto, Arial, sans-serif' }, 'VI');
  const bar = svgNode('rect', { x: '4', y: '21.6', width: '16', height: '2.2', rx: '1.1', fill: '#f03' });
  const svg = svgNode('svg', { viewBox: '0 0 24 24' }, box, text, bar);
  svg.style.cssText = 'display:block;margin:auto;width:24px;height:24px;pointer-events:none';

  const el = document.createElement('button');
  el.className = 'ytp-button vl-dub-btn';
  el.type = 'button';
  el.setAttribute('aria-haspopup', 'menu');
  el.setAttribute('aria-label', label);
  el.append(svg);
  el.addEventListener('click', (e) => {
    e.stopPropagation();
    const byKey = e.detail === 0;
    if (!byKey) el.blur(); // để phím cách vẫn điều khiển video
    onClick(byKey);
  });

  const column = document.createElement('div'), name = document.createElement('span'); // vỏ của nút khi ở cột Shorts
  column.className = 'vl-dub-column';
  column.style.cssText = COLUMN;
  name.style.cssText = NAME;
  name.textContent = 'Thuyết minh';
  name.setAttribute('aria-hidden', 'true');

  let pulse = null;
  return {
    el,
    /** slot: của controlSlot() */
    isIn: (slot) => (slot.kind === 'column' ? el.parentNode === column && column.parentNode === slot.bar : el.parentNode === slot.bar),
    put({ bar: place, before, kind }) {
      el.className = kind === 'player' ? 'ytp-button vl-dub-btn' : 'vl-dub-btn';
      el.style.cssText = { player: 'color:#fff', column: ROUND, corner: ROUND + ON_VIDEO }[kind];
      if (kind === 'column') column.append(el, name); else column.remove();
      place.insertBefore(kind === 'column' ? column : el, before);
    },
    /** state: off | loading | on */
    paint(state, menuOpen) {
      el.title = menuOpen ? '' : label; // bảng đang mở thì chú thích che mất
      el.setAttribute('aria-expanded', String(menuOpen));
      if (el.dataset.state === state) return;
      el.dataset.state = state;
      bar.style.display = state === 'off' ? 'none' : '';
      box.setAttribute('fill', state === 'on' ? 'currentColor' : 'none');
      text.setAttribute('fill', state === 'on' ? 'var(--vl-ink,#0f0f0f)' : 'currentColor');
      if (pulse) pulse.cancel();
      pulse = state === 'loading' ? svg.animate({ opacity: [1, 0.3, 1] }, { duration: 1100, iterations: Infinity }) : null;
    }
  };
}
