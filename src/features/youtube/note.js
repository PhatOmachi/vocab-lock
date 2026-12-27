/* Dòng trạng thái phía trên nút VI */

import { h } from '../../ui/dom.js';
import { coveredBottom, player } from './page.js';

const HOST = 'position:absolute;right:16px;bottom:136px;z-index:60;display:none;max-width:min(420px,80%)';
const BOX = 'font:500 14px/1.45 Roboto,Arial,sans-serif;color:#fff;background:rgba(33,33,33,.96);border:1px solid rgba(255,255,255,.28);border-radius:10px;padding:9px 13px;display:flex;gap:12px;align-items:center;box-shadow:0 2px 10px rgba(0,0,0,.35)';
const BUTTON = 'font:inherit;border:0;border-radius:16px;padding:5px 12px;cursor:pointer;white-space:nowrap;';
const MAIN = 'color:#0f0f0f;background:#fff', OTHER = 'color:#fff;background:rgba(255,255,255,.18)';

const styled = (el, css) => { el.style.cssText = css; return el; };

/** clear(): chỗ trống tối thiểu tính từ đáy trình phát (px), để không đè lên phụ đề và bảng công tắc */
export function createNote({ clear }) {
  let host = null, box = null, timer = 0, text = '';

  function build() {
    host = styled(document.createElement('vl-dub'), HOST);
    box = styled(h('div', { role: 'status' }), BOX);
    host.attachShadow({ mode: 'closed' }).append(box);
    for (const t of ['click', 'dblclick', 'mousedown', 'pointerdown']) host.addEventListener(t, (e) => e.stopPropagation());
  }

  const note = {
    get text() { return text; },
    place() { if (host) host.style.bottom = `${Math.max(136, coveredBottom() + 16, clear())}px`; },
    hide() { note.say(''); },
    /** text rỗng = ẩn. ms: tự ẩn sau ngần ấy. buttons: [[nhãn, hàm]] */
    say(next, { ms = 0, buttons = [] } = {}) {
      clearTimeout(timer);
      text = next;
      if (!text) { if (host) host.style.display = 'none'; return; }
      const p = player();
      if (!p) return;
      if (!host) build();
      if (host.parentNode !== p) p.append(host);
      box.replaceChildren(h('span', {}, text),
        ...buttons.map(([label, onclick], i) => styled(h('button', { type: 'button', onclick }, label), BUTTON + (i ? OTHER : MAIN))));
      note.place();
      host.style.display = 'block';
      if (ms) timer = setTimeout(note.hide, ms);
    },
    /** Hỏi có / không ngay trên trình phát */
    confirm: (question, yes, no) => new Promise((resolve) => {
      note.say(question, { buttons: [[yes, () => { note.hide(); resolve(true); }], [no, () => resolve(false)]] });
    })
  };
  return note;
}
