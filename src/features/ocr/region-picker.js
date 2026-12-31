/* Lớp phủ chọn vùng: kéo chuột vẽ khung, Esc / chuột phải huỷ */

import { h } from '../../ui/dom.js';

const MIN = 12; // kéo nhỏ hơn thì coi như bấm nhầm (px)
const clamp = (v, max) => Math.max(0, Math.min(v, max));

/** onPick({ x, y, w, h }) tính bằng px khung nhìn */
export function createRegionPicker({ host, stage }, onPick) {
  let layer = null;

  function close() {
    if (layer) layer.remove();
    layer = null;
  }

  function open() {
    if (!stage.claim()) return;
    const outline = h('div', { class: 'ocrrect', hidden: true }), size = h('div', { class: 'ocrsize', hidden: true });
    let from = null, to = null; // null: chưa kéo

    /** Khung đang kéo, kẹp trong khung nhìn (có thể kéo ra ngoài cửa sổ) */
    const region = () => {
      const vw = window.innerWidth, vh = window.innerHeight;
      const x = clamp(Math.min(from.x, to.x), vw), y = clamp(Math.min(from.y, to.y), vh);
      return { x, y, w: clamp(Math.max(from.x, to.x), vw) - x, h: clamp(Math.max(from.y, to.y), vh) - y };
    };
    const paint = () => {
      const r = region();
      outline.hidden = false;
      Object.assign(outline.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` });
      size.hidden = r.w < 20 && r.h < 20;
      size.textContent = `${Math.round(r.w)} × ${Math.round(r.h)}`;
      const below = r.y + r.h + 6;
      size.style.left = `${Math.max(4, Math.min(r.x + r.w - 44, window.innerWidth - 84))}px`;
      size.style.top = `${below > window.innerHeight - 24 ? Math.max(4, r.y - 26) : below}px`;
    };

    layer = h('div', {
      class: 'ocrsel',
      onpointerdown(e) {
        if (e.button !== 0 || e.isPrimary === false) return;
        e.preventDefault();
        from = to = { x: e.clientX, y: e.clientY };
        try { layer.setPointerCapture(e.pointerId); } catch (err) { /* bỏ qua */ }
        paint();
      },
      onpointermove(e) {
        if (!from) return;
        to = { x: e.clientX, y: e.clientY };
        paint();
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
    }, h('div', { class: 'ocrhint' }, 'Kéo để chọn vùng cần dịch · Esc để huỷ'), outline, size);
    host.show(layer);
  }

  return stage.add({ open, close, get isOpen() { return !!layer; } });
}
