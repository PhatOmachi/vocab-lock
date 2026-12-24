/* Nút trên thanh điều khiển: bong bóng thoại có chữ VI. Đang chạy thì tô trắng, có gạch đỏ; đang chuẩn bị thì nhấp nháy */

const NS = 'http://www.w3.org/2000/svg';

function svgNode(tag, attrs, ...kids) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  n.append(...kids);
  return n;
}

/** onClick(bấm bằng bàn phím?) */
export function createPlayerButton({ label, onClick }) {
  const box = svgNode('path', { d: 'M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-7l-4 3.5V17H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z', fill: 'none', stroke: '#fff', 'stroke-width': '1.8', 'stroke-linejoin': 'round' });
  const text = svgNode('text', { x: '12', y: '13.7', 'text-anchor': 'middle', fill: '#fff', 'font-size': '8.5', 'font-weight': '700', 'font-family': 'Roboto, Arial, sans-serif' }, 'VI');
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

  let pulse = null;
  return {
    el,
    /** state: off | loading | on */
    paint(state, menuOpen) {
      el.title = menuOpen ? '' : label; // bảng đang mở thì chú thích che mất
      el.setAttribute('aria-expanded', String(menuOpen));
      if (el.dataset.state === state) return;
      el.dataset.state = state;
      bar.style.display = state === 'off' ? 'none' : '';
      box.setAttribute('fill', state === 'on' ? '#fff' : 'none');
      text.setAttribute('fill', state === 'on' ? '#0f0f0f' : '#fff');
      if (pulse) pulse.cancel();
      pulse = state === 'loading' ? svg.animate({ opacity: [1, 0.3, 1] }, { duration: 1100, iterations: Infinity }) : null;
    }
  };
}
