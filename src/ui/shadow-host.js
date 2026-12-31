/* Nơi chứa giao diện trên trang web: một shadow root để CSS của trang không lẫn vào */

// Sự kiện phát sinh bên trong giao diện của mình thì không cho lọt ra trang (tránh phím tắt của Facebook, Reddit...)
export const STOP_INSIDE = ['keydown', 'keyup', 'keypress', 'beforeinput', 'input', 'paste', 'cut', 'copy',
  'wheel', 'mousedown', 'mouseup', 'click', 'dblclick', 'contextmenu',
  'pointerdown', 'pointerup', 'touchstart', 'touchmove', 'touchend', 'focusin', 'focusout'];

const STYLE = { all: 'initial', position: 'fixed', inset: '0', 'pointer-events': 'none', display: 'block' };

/**
 * onTop(): phải gắn thẳng vào <html> dù trang đang toàn màn hình (vd màn hình khóa cần đè lên cả trang)
 * mode 'closed': script của trang không đọc được nội dung
 */
export function createShadowHost({ css, tag = 'vocab-lock-ui', id = '', zIndex = 2147483647, mode = 'open', onTop = () => false }) {
  let el = null, root = null;

  function build() {
    el = document.createElement(tag);
    if (id) el.id = id;
    for (const [p, v] of Object.entries({ ...STYLE, 'z-index': String(zIndex) })) el.style.setProperty(p, v, 'important'); // CSSOM: không bị CSP của trang chặn
    root = el.attachShadow({ mode });
    try {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(css);
      root.adoptedStyleSheets = [sheet];
    } catch (e) {
      const s = document.createElement('style');
      s.textContent = css;
      root.appendChild(s);
    }
    for (const [type, fn] of host.listeners) root.addEventListener(type, fn);
    for (const t of STOP_INSIDE) root.addEventListener(t, (e) => e.stopPropagation());
  }

  const host = {
    listeners: [],
    get el() { return el; },
    get root() { return root; },
    /** Gắn vào trang. Trang đang toàn màn hình thì phải nằm trong phần tử đó mới thấy được */
    mount() {
      if (!el) build();
      const fs = onTop() ? null : document.fullscreenElement;
      const home = fs && !/^(VIDEO|IFRAME|IMG|CANVAS)$/.test(fs.tagName) ? fs : document.documentElement;
      if (home && el.parentNode !== home) home.appendChild(el);
    },
    show(node) {
      host.mount();
      root.appendChild(node);
      return node;
    },
    /** Nghe sự kiện bên trong giao diện (gọi trước khi hiện lần đầu) */
    on(type, fn) { host.listeners.push([type, fn]); },
    /** Node (kể cả text node trong shadow root) có thuộc giao diện này không */
    contains(n) {
      if (!n || !el) return false;
      if (n === el || el.contains(n)) return true;
      try { return !!n.getRootNode && n.getRootNode() === root; } catch (e) { return false; }
    },
    hasEvent(e) {
      const path = e.composedPath ? e.composedPath() : [];
      return !!((el && path.includes(el)) || host.contains(e.target));
    },
    setVisible(on) { if (el) el.style.setProperty('display', on ? 'block' : 'none', 'important'); },
    remove() { if (el) el.remove(); }
  };
  return host;
}
